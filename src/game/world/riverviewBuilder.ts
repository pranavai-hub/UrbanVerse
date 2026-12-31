import * as THREE from 'three';
import {
  ALL_RIVERVIEW_BUILDINGS,
  RIVERVIEW_BUS_STOPS,
  RIVERVIEW_CENTER,
  RIVERVIEW_LANDMARK_BUILDINGS,
  RIVERVIEW_RIVER_CHANNEL,
  RIVERVIEW_ROAD_CORRIDORS,
  RiverviewBuildingSpec,
} from './riverviewTown';

export interface RiverviewTownHandle {
  group: THREE.Group;
  hingeDoorMeshes: Map<string, { pivot: THREE.Group; openAngle: number; closedAngle: number; isOpen: boolean }>;
  update: (timeSec: number, dt: number) => void;
  dispose: () => void;
}

function isClearOfRiverviewCorridors(x: number, z: number): boolean {
  for (const rx of RIVERVIEW_ROAD_CORRIDORS.nsXs) {
    if (Math.abs(x - rx) < RIVERVIEW_ROAD_CORRIDORS.halfWidth + 3.5) return false;
  }
  for (const rz of RIVERVIEW_ROAD_CORRIDORS.ewZs) {
    if (Math.abs(z - rz) < RIVERVIEW_ROAD_CORRIDORS.halfWidth + 3.5) return false;
  }
  if (z >= RIVERVIEW_RIVER_CHANNEL.minZ - 5 && z <= RIVERVIEW_RIVER_CHANNEL.maxZ + 5) return false;
  for (let i = 0; i < ALL_RIVERVIEW_BUILDINGS.length; i++) {
    const c = ALL_RIVERVIEW_BUILDINGS[i].collider;
    if (x >= c.minX - 4.2 && x <= c.maxX + 4.2 && z >= c.minZ - 4.2 && z <= c.maxZ + 4.2) {
      return false;
    }
  }
  return true;
}

function createRiverviewFacadeTexture(facadeHex: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = facadeHex;
    ctx.fillRect(0, 0, 256, 256);
    // Masonry / brick foundation plinth
    ctx.fillStyle = '#78716c';
    ctx.fillRect(0, 214, 256, 42);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 118, 256, 8);
    ctx.fillRect(0, 208, 256, 6);
    // Warm traditional multi-pane windows with shutters
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const wx = 15 + c * 60;
        const wy = 22 + r * 92;
        ctx.fillStyle = accentHex;
        ctx.fillRect(wx - 4, wy - 2, 42, 58);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(wx, wy, 34, 54);
        ctx.fillStyle = '#44403c';
        ctx.fillRect(wx + 16, wy, 2, 54);
        ctx.fillRect(wx, wy + 26, 34, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildRiverviewTown(): RiverviewTownHandle {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'RiverviewTown_Phase19_Redevelopment';

  const Y = RIVERVIEW_CENTER.y; // 12.0 m
  const hingeDoorMeshes = new Map<
    string,
    { pivot: THREE.Group; openAngle: number; closedAngle: number; isOpen: boolean }
  >();
  const texturesToDispose: THREE.Texture[] = [];

  // Shared materials
  const meadowMat = new THREE.MeshStandardMaterial({ color: 0x56823a, roughness: 0.92 });
  const sandbarMat = new THREE.MeshStandardMaterial({ color: 0xd6c7a1, roughness: 0.9 });
  const mudBankMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.94 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.86 });
  const cobbleWalkMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.82 });
  const bikePathMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.84 });
  const yellowStripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.72 });
  const whiteStripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const stoneEmbankmentMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 });
  const bridgeSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.46, metalness: 0.52 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.84 });
  const darkTimberMat = new THREE.MeshStandardMaterial({ color: 0x452613, roughness: 0.86 });
  const riverDeepMat = new THREE.MeshStandardMaterial({
    color: 0x0369a1,
    roughness: 0.14,
    metalness: 0.3,
    transparent: true,
    opacity: 0.9,
  });
  const riverShallowMat = new THREE.MeshStandardMaterial({
    color: 0x0d9488,
    roughness: 0.2,
    metalness: 0.2,
    transparent: true,
    opacity: 0.76,
  });
  const shelterGlassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.14,
    metalness: 0.1,
    transparent: true,
    opacity: 0.32,
  });
  const interiorFloorMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.78 });
  const warmWoodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 });

  // ============================================================================
  // 1. GROUND PLATE, WINDING RIVER CHANNEL, STONE EMBANKMENTS & SANDBAR ISLAND
  // ============================================================================
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(472, 0.36, 472), meadowMat);
  basePlate.position.set(RIVERVIEW_CENTER.x, Y - 0.22, RIVERVIEW_CENTER.z);
  basePlate.receiveShadow = true;
  rootGroup.add(basePlate);

  // Winding river channel across full town width (z ~ -7136 with natural S-curve modulation)
  const riverSegments = 22;
  const segLen = 472 / riverSegments;
  for (let i = 0; i < riverSegments; i++) {
    const sx = -17436 + (i + 0.5) * segLen;
    const curveOffset = Math.sin(i * 0.42) * 5.2;
    const cz = RIVERVIEW_RIVER_CHANNEL.centerZ + curveOffset;
    const localWidth = 34 + Math.cos(i * 0.55) * 5.5;

    // Stone flood-protection embankments & gravel banks along north & south edges
    const bankN = new THREE.Mesh(
      new THREE.BoxGeometry(segLen + 2, 0.48, 4.4),
      i % 3 === 0 ? mudBankMat : stoneEmbankmentMat
    );
    bankN.position.set(sx, Y + 0.12, cz - localWidth * 0.5 - 1.8);
    const bankS = new THREE.Mesh(
      new THREE.BoxGeometry(segLen + 2, 0.48, 4.4),
      i % 3 === 1 ? sandbarMat : stoneEmbankmentMat
    );
    bankS.position.set(sx, Y + 0.12, cz + localWidth * 0.5 + 1.8);

    // Shallow bank margins + deeper central channel (elevated cleanly above basePlate)
    const shallowMesh = new THREE.Mesh(new THREE.PlaneGeometry(segLen + 2, localWidth + 1), riverShallowMat);
    shallowMesh.rotation.x = -Math.PI / 2;
    shallowMesh.position.set(sx, Y + 0.02, cz);

    const deepMesh = new THREE.Mesh(new THREE.PlaneGeometry(segLen + 2, localWidth * 0.62), riverDeepMat);
    deepMesh.rotation.x = -Math.PI / 2;
    deepMesh.position.set(sx, Y + 0.04, cz);

    rootGroup.add(bankN, bankS, shallowMesh, deepMesh);
  }

  // Natural Willow Sandbar Island inside Riverview Channel near Riverbend Park (x = -17145, z = -7136)
  const island = new THREE.Group();
  island.position.set(-17145, Y, -7136);
  const sandMound = new THREE.Mesh(new THREE.CylinderGeometry(11, 15, 0.9, 14), sandbarMat);
  sandMound.scale.set(1.8, 1, 0.58);
  sandMound.position.y = 0.25;
  const grassCap = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 11.2, 0.6, 14), meadowMat);
  grassCap.scale.set(1.7, 1, 0.52);
  grassCap.position.y = 0.72;
  island.add(sandMound, grassCap);
  // 2 weeping willows on the sandbar island
  for (const ix of [-6, 5]) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 3.2, 6), timberMat);
    tr.position.set(ix, 2.2, 0);
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(1.2, 2.7, 3.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.88 })
    );
    crown.position.set(ix, 3.8, 0);
    island.add(tr, crown);
  }
  rootGroup.add(island);

  // ============================================================================
  // 2. ROADS, CYCLING PROMENADES, PARKING & 4 DETAILED BRIDGES OVER THE RIVER
  // ============================================================================
  for (const rx of RIVERVIEW_ROAD_CORRIDORS.nsXs) {
    // North & south road approaches (meeting the bridges seamlessly!)
    const road = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.14, 456), asphaltMat);
    road.position.set(rx, Y + 0.04, RIVERVIEW_CENTER.z);
    road.receiveShadow = true;
    rootGroup.add(road);
    for (const side of [-8.2, 8.2]) {
      const walk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 456), cobbleWalkMat);
      walk.position.set(rx + side, Y + 0.06, RIVERVIEW_CENTER.z);
      rootGroup.add(walk);
    }
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 448), yellowStripeMat);
    line.position.set(rx, Y + 0.05, RIVERVIEW_CENTER.z);
    rootGroup.add(line);
  }

  for (const rz of RIVERVIEW_ROAD_CORRIDORS.ewZs) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(456, 0.14, 14.0), asphaltMat);
    road.position.set(RIVERVIEW_CENTER.x, Y + 0.04, rz);
    road.receiveShadow = true;
    rootGroup.add(road);
    for (const side of [-8.2, 8.2]) {
      const walk = new THREE.Mesh(new THREE.BoxGeometry(456, 0.18, 2.4), cobbleWalkMat);
      walk.position.set(RIVERVIEW_CENTER.x, Y + 0.06, rz + side);
      rootGroup.add(walk);
    }
    const line = new THREE.Mesh(new THREE.BoxGeometry(448, 0.16, 0.28), yellowStripeMat);
    line.position.set(RIVERVIEW_CENTER.x, Y + 0.05, rz);
    rootGroup.add(line);
  }

  // Riverside Cycling & Pedestrian Promenades flanking the north & south banks
  for (const pz of [-7164, -7108]) {
    const cycleLane = new THREE.Mesh(new THREE.BoxGeometry(448, 0.15, 3.2), bikePathMat);
    cycleLane.position.set(RIVERVIEW_CENTER.x, Y + 0.06, pz);
    rootGroup.add(cycleLane);
  }

  // 4 Architectural Bridges spanning the Riverview Channel (3 Road Arch/Truss Bridges + 1 Pedestrian Footbridge)
  for (const br of RIVERVIEW_RIVER_CHANNEL.bridges) {
    const bGrp = new THREE.Group();
    bGrp.position.set(br.x, Y, RIVERVIEW_RIVER_CHANNEL.centerZ);
    const spanLen = 54;
    const deckMat = br.kind === 'pedestrian' ? timberMat : asphaltMat;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(br.width, 0.65, spanLen), deckMat);
    deck.position.y = 0.55;
    bGrp.add(deck);

    // Bridge piers & railings
    for (const side of [-br.width * 0.5 + 0.35, br.width * 0.5 - 0.35]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 1.25, spanLen),
        br.kind === 'pedestrian' ? darkTimberMat : bridgeSteelMat
      );
      rail.position.set(side, 1.45, 0);
      bGrp.add(rail);

      // Decorative steel arch ribs for the central & west road bridges
      if (br.kind === 'road') {
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(22, 0.42, 8, 22, Math.PI),
          br.id === 'bridge_rv_east' ? timberMat : bridgeSteelMat
        );
        arch.rotation.y = Math.PI * 0.5;
        arch.position.set(side, 0.6, 0);
        bGrp.add(arch);
      }
    }
    // Stone bridge abutments & river piers
    for (const pz of [-22, -8, 8, 22]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(br.width + 1.2, 2.2, 2.4), stoneEmbankmentMat);
      pier.position.set(0, -0.5, pz);
      bGrp.add(pier);
    }
    rootGroup.add(bGrp);
  }

  // Public Town Parking Area beside Commercial Shopping & Hospital
  const parking = new THREE.Mesh(new THREE.BoxGeometry(34, 0.12, 20), asphaltMat);
  parking.position.set(-17255, Y + 0.03, -7000);
  rootGroup.add(parking);
  for (let i = 0; i < 8; i++) {
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 5.5), whiteStripeMat);
    mark.position.set(-17270 + i * 4.2, Y + 0.05, -7000);
    rootGroup.add(mark);
  }

  // ============================================================================
  // 3. 15 ENTERABLE LANDMARK BUILDINGS + 23 VARIED TOWN STRUCTURES
  // ============================================================================
  const addRoof = (b: RiverviewBuildingSpec, grp: THREE.Group) => {
    const roofMat = new THREE.MeshStandardMaterial({ color: b.roofColor, roughness: 0.74 });
    const accentMat = new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.55 });
    if (b.roofStyle === 'clock_spire') {
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(b.width, b.depth) * 0.68, 4.0, 4),
        roofMat
      );
      roof.rotation.y = Math.PI * 0.25;
      roof.position.y = b.height + 2.0;
      const spireBase = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 13.5, 5.6),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 })
      );
      spireBase.position.y = b.height + 8.5;
      const clockFace = new THREE.Mesh(
        new THREE.CylinderGeometry(1.6, 1.6, 5.9, 16),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 0.35 })
      );
      clockFace.rotation.x = Math.PI * 0.5;
      clockFace.position.y = b.height + 11.2;
      const spireCap = new THREE.Mesh(new THREE.ConeGeometry(4.4, 7.5, 4), roofMat);
      spireCap.rotation.y = Math.PI * 0.25;
      spireCap.position.y = b.height + 19.0;
      grp.add(roof, spireBase, clockFace, spireCap);
    } else if (b.roofStyle === 'gable' || b.roofStyle === 'hip_brick') {
      const rh = b.roofStyle === 'hip_brick' ? 3.2 : 4.0;
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(b.width, b.depth) * 0.72, rh, 4),
        roofMat
      );
      roof.rotation.y = Math.PI * 0.25;
      roof.scale.set(b.width / Math.max(b.width, b.depth), 1, b.depth / Math.max(b.width, b.depth));
      roof.position.y = b.height + rh * 0.5;
      grp.add(roof);
    } else if (b.roofStyle === 'pavilion') {
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(b.width + 3.0, 0.55, b.depth + 3.0), roofMat);
      canopy.position.y = b.height + 0.3;
      const dome = new THREE.Mesh(new THREE.ConeGeometry(Math.min(b.width, b.depth) * 0.42, 3.2, 8), accentMat);
      dome.position.y = b.height + 2.1;
      grp.add(canopy, dome);
    } else if (b.roofStyle === 'shed_industrial') {
      const shed = new THREE.Mesh(new THREE.BoxGeometry(b.width + 1.4, 0.55, b.depth + 1.4), roofMat);
      shed.position.y = b.height + 0.45;
      shed.rotation.x = 0.07;
      grp.add(shed);
    } else {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.8, 0.7, b.depth + 0.8), roofMat);
      parapet.position.y = b.height + 0.35;
      const band = new THREE.Mesh(new THREE.BoxGeometry(b.width + 1.0, 0.26, b.depth + 1.0), accentMat);
      band.position.y = b.height + 0.8;
      grp.add(parapet, band);
    }
  };

  for (const b of RIVERVIEW_LANDMARK_BUILDINGS) {
    const grp = new THREE.Group();
    grp.position.set(b.x, Y, b.z);

    const tex = createRiverviewFacadeTexture(b.facadeColor, b.accentColor);
    texturesToDispose.push(tex);
    const wallMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.76 });
    const accentMat = new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.55 });

    const wallT = 0.65;
    const doorW = 3.2;
    const doorH = 3.1;
    const doorNorth = b.walkInDoor?.facing === 'north';

    const floorSlab = new THREE.Mesh(new THREE.BoxGeometry(b.width - 0.4, 0.22, b.depth - 0.4), interiorFloorMat);
    floorSlab.position.y = 0.11;
    grp.add(floorSlab);

    if (b.floors >= 2) {
      const upperFloor = new THREE.Mesh(new THREE.BoxGeometry(b.width - 1.2, 0.26, b.depth - 1.2), interiorFloorMat);
      upperFloor.position.y = 4.1;
      grp.add(upperFloor);
    }

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, b.height, b.depth), wallMat);
    leftWall.position.set(-b.width * 0.5 + wallT * 0.5, b.height * 0.5, 0);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, b.height, b.depth), wallMat);
    rightWall.position.set(b.width * 0.5 - wallT * 0.5, b.height * 0.5, 0);

    const doorWallZ = doorNorth ? -b.depth * 0.5 + wallT * 0.5 : b.depth * 0.5 - wallT * 0.5;
    const solidWallZ = doorNorth ? b.depth * 0.5 - wallT * 0.5 : -b.depth * 0.5 + wallT * 0.5;

    const solidWall = new THREE.Mesh(new THREE.BoxGeometry(b.width, b.height, wallT), wallMat);
    solidWall.position.set(0, b.height * 0.5, solidWallZ);

    const sideW = Math.max(1, (b.width - doorW) * 0.5);
    const dLeft = new THREE.Mesh(new THREE.BoxGeometry(sideW, b.height, wallT), wallMat);
    dLeft.position.set(-doorW * 0.5 - sideW * 0.5, b.height * 0.5, doorWallZ);
    const dRight = new THREE.Mesh(new THREE.BoxGeometry(sideW, b.height, wallT), wallMat);
    dRight.position.set(doorW * 0.5 + sideW * 0.5, b.height * 0.5, doorWallZ);
    const lintelH = Math.max(0.8, b.height - doorH);
    const dTop = new THREE.Mesh(new THREE.BoxGeometry(doorW, lintelH, wallT), wallMat);
    dTop.position.set(0, doorH + lintelH * 0.5, doorWallZ);

    const awning = new THREE.Mesh(new THREE.BoxGeometry(doorW + 2.8, 0.34, 2.2), accentMat);
    awning.position.set(0, doorH + 0.32, doorNorth ? -b.depth * 0.5 - 1.0 : b.depth * 0.5 + 1.0);
    grp.add(leftWall, rightWall, solidWall, dLeft, dRight, dTop, awning);

    // Hinged walk-in door leaf
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-doorW * 0.5 + 0.1, 0, doorNorth ? -b.depth * 0.5 + 0.25 : b.depth * 0.5 - 0.25);
    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.2, doorH - 0.1, 0.16), timberMat);
    doorLeaf.position.set((doorW - 0.2) * 0.5, doorH * 0.5, 0);
    doorPivot.add(doorLeaf);
    grp.add(doorPivot);
    hingeDoorMeshes.set(`door_${b.id}`, {
      pivot: doorPivot,
      closedAngle: 0,
      openAngle: doorNorth ? Math.PI * 0.55 : -Math.PI * 0.55,
      isOpen: false,
    });

    // Interior reception desk
    const desk = new THREE.Mesh(new THREE.BoxGeometry(Math.min(6.5, b.width * 0.34), 1.15, 1.4), warmWoodMat);
    desk.position.set(0, 0.65, doorNorth ? b.depth * 0.16 : -b.depth * 0.16);
    grp.add(desk);

    addRoof(b, grp);
    rootGroup.add(grp);
  }

  // 23 Accent Structures (houses, cottages, apartments, boutiques)
  for (const b of ALL_RIVERVIEW_BUILDINGS) {
    if (b.enterable) continue;
    const grp = new THREE.Group();
    grp.position.set(b.x, Y, b.z);
    const tex = createRiverviewFacadeTexture(b.facadeColor, b.accentColor);
    texturesToDispose.push(tex);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(b.width, b.height, b.depth),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78 })
    );
    body.position.y = b.height * 0.5;
    grp.add(body);
    // Decorative balcony ledges on multi-story residential buildings
    if (b.floors >= 2) {
      const balcony = new THREE.Mesh(new THREE.BoxGeometry(b.width * 0.45, 0.24, 1.6), darkTimberMat);
      balcony.position.set(0, 4.1, b.depth * 0.5 + 0.7);
      grp.add(balcony);
    }
    addRoof(b, grp);
    rootGroup.add(grp);
  }

  // ============================================================================
  // 4. 4 ROUTE 901 OPEN 4-POST GLASS TRANSIT SHELTERS (OFFSET CLEAR)
  // ============================================================================
  for (const stop of RIVERVIEW_BUS_STOPS) {
    const sh = new THREE.Group();
    sh.position.set(stop.pos.x - 2.6, Y, stop.pos.z - 2.2);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.28, 2.4), bridgeSteelMat);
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
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 0.55), timberMat);
    bench.position.set(0, 0.55, -0.45);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.45, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x059669, emissive: 0x34d399, emissiveIntensity: 0.45 })
    );
    sign.position.set(0, 2.75, 1.15);
    sh.add(roof, glassBack, bench, sign);
    rootGroup.add(sh);
  }

  // ============================================================================
  // 5. DIVERSE MULTI-SPECIES VEGETATION (BROADLEAF, CONIFERS, WILLOWS, REEDS, FLOWERS)
  // ============================================================================
  const broadleaf: Array<{ x: number; z: number; scale: number; tint: number }> = [];
  const conifers: Array<{ x: number; z: number; scale: number }> = [];
  const willows: Array<{ x: number; z: number; scale: number }> = [];
  const reeds: Array<{ x: number; z: number; scale: number }> = [];
  const flowers: Array<{ x: number; z: number; tint: number }> = [];

  // Riverbank weeping willows & wetland reeds along both riverbanks
  for (let i = 0; i < 36; i++) {
    const rx = -17420 + i * 12.6;
    const isNearBridge = RIVERVIEW_RIVER_CHANNEL.bridges.some((b) => Math.abs(rx - b.x) < b.width * 0.75 + 4);
    if (isNearBridge) continue;
    const northBankZ = -7161;
    const southBankZ = -7111;
    if (i % 2 === 0) {
      willows.push({ x: rx, z: northBankZ, scale: 0.88 + (i % 3) * 0.16 });
      reeds.push({ x: rx + 2.5, z: -7155, scale: 0.85 + (i % 3) * 0.2 });
    } else {
      willows.push({ x: rx, z: southBankZ, scale: 0.85 + (i % 4) * 0.14 });
      reeds.push({ x: rx - 2.0, z: -7117, scale: 0.85 + (i % 3) * 0.2 });
    }
  }

  // Diverse town trees & park flowerbeds
  for (let i = 0; i < 420; i++) {
    const rx = -17422 + (((Math.sin(i * 17.13) * 43758.5453) % 1) + 1) % 1 * 444;
    const rz = -7272 + (((Math.sin(i * 63.71) * 19341.123) % 1) + 1) % 1 * 444;
    if (!isClearOfRiverviewCorridors(rx, rz)) continue;
    const s = 0.78 + (i % 5) * 0.16;
    if (i % 6 === 0) {
      conifers.push({ x: rx, z: rz, scale: s });
    } else if (i % 5 === 0) {
      flowers.push({ x: rx, z: rz, tint: i % 3 });
    } else {
      broadleaf.push({ x: rx, z: rz, scale: s, tint: i % 3 });
    }
  }

  const dummy = new THREE.Object3D();

  // Broadleaf Maple, Elm & Oak trees
  if (broadleaf.length > 0) {
    const tMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.38, 3.6, 7), darkTimberMat, broadleaf.length);
    const cMesh = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(2.5, 1),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }),
      broadleaf.length
    );
    const colors = [new THREE.Color(0x2f855a), new THREE.Color(0x4d7c0f), new THREE.Color(0xeab308)];
    broadleaf.forEach((p, idx) => {
      dummy.position.set(p.x, Y + 1.8 * p.scale, p.z);
      dummy.rotation.set(0, idx * 0.6, 0);
      dummy.scale.set(p.scale, p.scale, p.scale);
      dummy.updateMatrix();
      tMesh.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, Y + 4.4 * p.scale, p.z);
      dummy.scale.set(p.scale * 1.1, p.scale * 0.9, p.scale * 1.05);
      dummy.updateMatrix();
      cMesh.setMatrixAt(idx, dummy.matrix);
      cMesh.setColorAt(idx, colors[p.tint % colors.length]);
    });
    tMesh.instanceMatrix.needsUpdate = true;
    cMesh.instanceMatrix.needsUpdate = true;
    if (cMesh.instanceColor) cMesh.instanceColor.needsUpdate = true;
    rootGroup.add(tMesh, cMesh);
  }

  // Coniferous Pines
  if (conifers.length > 0) {
    const tMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.34, 4.0, 6), darkTimberMat, conifers.length);
    const cMesh = new THREE.InstancedMesh(
      new THREE.ConeGeometry(2.2, 6.2, 7),
      new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.9 }),
      conifers.length
    );
    conifers.forEach((p, idx) => {
      dummy.position.set(p.x, Y + 2.0 * p.scale, p.z);
      dummy.rotation.set(0, idx * 0.5, 0);
      dummy.scale.set(p.scale, p.scale, p.scale);
      dummy.updateMatrix();
      tMesh.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, Y + 5.6 * p.scale, p.z);
      dummy.updateMatrix();
      cMesh.setMatrixAt(idx, dummy.matrix);
    });
    tMesh.instanceMatrix.needsUpdate = true;
    cMesh.instanceMatrix.needsUpdate = true;
    rootGroup.add(tMesh, cMesh);
  }

  // Riverbank Weeping Willows
  if (willows.length > 0) {
    const tMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.42, 3.6, 7), timberMat, willows.length);
    const cMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(1.3, 3.0, 4.2, 9),
      new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.86 }),
      willows.length
    );
    willows.forEach((p, idx) => {
      dummy.position.set(p.x, Y + 1.8 * p.scale, p.z);
      dummy.rotation.set(0, idx * 0.9, 0);
      dummy.scale.set(p.scale, p.scale, p.scale);
      dummy.updateMatrix();
      tMesh.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, Y + 3.8 * p.scale, p.z);
      dummy.updateMatrix();
      cMesh.setMatrixAt(idx, dummy.matrix);
    });
    tMesh.instanceMatrix.needsUpdate = true;
    cMesh.instanceMatrix.needsUpdate = true;
    rootGroup.add(tMesh, cMesh);
  }

  // River Reeds & Flowering Bushes
  if (reeds.length > 0) {
    const rMesh = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.5, 2.1, 5),
      new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.92 }),
      reeds.length
    );
    reeds.forEach((p, idx) => {
      dummy.position.set(p.x, Y + 0.85 * p.scale, p.z);
      dummy.rotation.set(0, idx * 0.7, 0);
      dummy.scale.set(p.scale, p.scale, p.scale);
      dummy.updateMatrix();
      rMesh.setMatrixAt(idx, dummy.matrix);
    });
    rMesh.instanceMatrix.needsUpdate = true;
    rootGroup.add(rMesh);
  }

  if (flowers.length > 0) {
    const fMesh = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.75, 0),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 }),
      flowers.length
    );
    const fColors = [new THREE.Color(0xf43f5e), new THREE.Color(0xfacc15), new THREE.Color(0xa855f7)];
    flowers.forEach((p, idx) => {
      dummy.position.set(p.x, Y + 0.45, p.z);
      dummy.rotation.set(0, idx * 0.5, 0);
      dummy.scale.set(1.2, 0.75, 1.2);
      dummy.updateMatrix();
      fMesh.setMatrixAt(idx, dummy.matrix);
      fMesh.setColorAt(idx, fColors[p.tint % fColors.length]);
    });
    fMesh.instanceMatrix.needsUpdate = true;
    if (fMesh.instanceColor) fMesh.instanceColor.needsUpdate = true;
    rootGroup.add(fMesh);
  }

  // ============================================================================
  // 6. ANIMATED RIVER BOAT TOUR & RIVER DUCKS
  // ============================================================================
  const tourBoat = new THREE.Group();
  const bHull = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1.0, 9.4),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 })
  );
  bHull.position.y = 0.5;
  const bCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.25, 6.2),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 })
  );
  bCanopy.position.y = 2.2;
  tourBoat.add(bHull, bCanopy);
  tourBoat.rotation.y = Math.PI * 0.5;
  tourBoat.position.set(-17260, Y + 0.05, -7134);
  rootGroup.add(tourBoat);

  const ducks: Array<{ grp: THREE.Group; cx: number; cz: number; phase: number }> = [];
  const duckMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
  const duckHeadMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 });
  for (let i = 0; i < 6; i++) {
    const dGrp = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 7, 6), duckMat);
    body.scale.set(0.8, 0.65, 1.3);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), duckHeadMat);
    head.position.set(0, 0.24, 0.32);
    dGrp.add(body, head);
    rootGroup.add(dGrp);
    ducks.push({ grp: dGrp, cx: -17380 + i * 64, cz: -7138 + (i % 2) * 8, phase: i * 1.2 });
  }

  const update = (timeSec: number, dt: number) => {
    // Riverboat gliding gently west-east along Riverview Channel
    const t = (Math.sin(timeSec * 0.065) + 1) * 0.5;
    tourBoat.position.x = -17395 + t * 380;
    tourBoat.position.y = Y + 0.05 + Math.sin(timeSec * 2.0) * 0.05;
    tourBoat.rotation.y = Math.cos(timeSec * 0.065) >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;

    for (const dk of ducks) {
      const a = timeSec * 0.25 + dk.phase;
      dk.grp.position.set(dk.cx + Math.cos(a) * 6, Y + 0.12, dk.cz + Math.sin(a) * 3.5);
      dk.grp.rotation.y = Math.atan2(-Math.sin(a) * 6, Math.cos(a) * 3.5);
    }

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
