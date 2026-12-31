import * as THREE from 'three';
import {
  ALL_WESTRIDGE_BUILDINGS,
  WESTRIDGE_BUS_STOPS,
  WESTRIDGE_CENTER,
  WESTRIDGE_CLIFF_DROP_ZONE,
  WESTRIDGE_ROAD_CORRIDORS,
  WestridgeBuildingSpec,
} from './westridgeCliffs';

export interface WestridgeCliffsHandle {
  group: THREE.Group;
  hingeDoorMeshes: Map<string, { pivot: THREE.Group; openAngle: number; closedAngle: number; isOpen: boolean }>;
  update: (timeSec: number, dt: number) => void;
  dispose: () => void;
}

function isClearOfWestridgeCorridors(x: number, z: number): boolean {
  for (const rx of WESTRIDGE_ROAD_CORRIDORS.nsXs) {
    if (Math.abs(x - rx) < WESTRIDGE_ROAD_CORRIDORS.halfWidth + 4.0) return false;
  }
  for (const rz of WESTRIDGE_ROAD_CORRIDORS.ewZs) {
    if (Math.abs(z - rz) < WESTRIDGE_ROAD_CORRIDORS.halfWidth + 4.0) return false;
  }
  if (x < WESTRIDGE_CLIFF_DROP_ZONE.maxX + 6) return false;
  for (let i = 0; i < ALL_WESTRIDGE_BUILDINGS.length; i++) {
    const c = ALL_WESTRIDGE_BUILDINGS[i].collider;
    if (x >= c.minX - 4.5 && x <= c.maxX + 4.5 && z >= c.minZ - 4.5 && z <= c.maxZ + 4.5) {
      return false;
    }
  }
  return true;
}

function createCliffStrataTexture(): THREE.Texture {
  if (typeof document === 'undefined') {
    const fallback = new THREE.DataTexture(new Uint8Array([90, 96, 108, 255]), 1, 1);
    fallback.wrapS = THREE.RepeatWrapping;
    fallback.wrapT = THREE.RepeatWrapping;
    return fallback;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bands = [
      { y: 0, h: 38, color: '#334155' },
      { y: 38, h: 32, color: '#475569' },
      { y: 70, h: 28, color: '#78716c' },
      { y: 98, h: 36, color: '#a8a29e' },
      { y: 134, h: 32, color: '#57534e' },
      { y: 166, h: 42, color: '#44403c' },
      { y: 208, h: 48, color: '#1e293b' },
    ];
    for (const b of bands) {
      ctx.fillStyle = b.color;
      ctx.fillRect(0, b.y, 256, b.h);
    }
    // Natural horizontal erosion crevices & vertical basalt jointing
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    for (let y = 18; y < 250; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 256; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.08 + y) * 3.5);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    for (let x = 16; x < 256; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + ((x % 3) - 1) * 6, 256);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 212, 256, 44);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 120, 256, 7);
    ctx.fillRect(0, 206, 256, 6);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const wx = 14 + c * 60;
        const wy = 22 + r * 92;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(wx - 3, wy - 3, 42, 62);
        const grad = ctx.createLinearGradient(wx, wy, wx, wy + 56);
        grad.addColorStop(0, '#bae6fd');
        grad.addColorStop(0.55, '#fef3c7');
        grad.addColorStop(1, '#fde68a');
        ctx.fillStyle = grad;
        ctx.fillRect(wx, wy, 36, 56);
        ctx.fillStyle = '#334155';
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

export function buildWestridgeCliffs(): WestridgeCliffsHandle {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'WestridgeCliffs_Phase21_Redevelopment';

  const Y = WESTRIDGE_CENTER.y; // 46.0 m
  const hingeDoorMeshes = new Map<
    string,
    { pivot: THREE.Group; openAngle: number; closedAngle: number; isOpen: boolean }
  >();
  const texturesToDispose: THREE.Texture[] = [];

  const strataTex = createCliffStrataTexture();
  strataTex.repeat.set(6, 2);
  texturesToDispose.push(strataTex);

  // Shared materials
  const cliffMeadowMat = new THREE.MeshStandardMaterial({ color: 0x4d7c3f, roughness: 0.92 });
  const cliffStrataMat = new THREE.MeshStandardMaterial({ map: strataTex, roughness: 0.9, metalness: 0.05 });
  const darkBasaltMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.92 });
  const sandstoneRockMat = new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.88 });
  const coveSandMat = new THREE.MeshStandardMaterial({ color: 0xd6c7a1, roughness: 0.9 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x27303f, roughness: 0.85 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.82 });
  const trailPathMat = new THREE.MeshStandardMaterial({ color: 0x9a7b56, roughness: 0.9 });
  const guardrailMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.45, metalness: 0.65 });
  const yellowStripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 });
  const whiteStripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const cedarTimberMat = new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.82 });
  const darkTimberMat = new THREE.MeshStandardMaterial({ color: 0x4a2e1b, roughness: 0.86 });
  const lighthouseWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const lighthouseRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    roughness: 0.14,
    metalness: 0.25,
    transparent: true,
    opacity: 0.58,
  });
  const tidalWaterMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.15,
    metalness: 0.3,
    transparent: true,
    opacity: 0.86,
  });
  const surfFoamMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.35,
    transparent: true,
    opacity: 0.82,
  });
  const interiorFloorMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.76 });
  const warmWoodMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.78 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.55 });

  // ============================================================================
  // 1. CLIFFTOP PLATEAU DECK, LAYERED BASALT ESCARPMENT, SEA ARCHES, CAVES & POOLS
  // ============================================================================
  const plateauDeck = new THREE.Mesh(new THREE.BoxGeometry(430, 0.36, 472), cliffMeadowMat);
  plateauDeck.position.set(-21380, Y - 0.22, WESTRIDGE_CENTER.z);
  plateauDeck.receiveShadow = true;
  rootGroup.add(plateauDeck);

  // Irregular multi-tiered sedimentary & basalt cliff face along western escarpment (x ~ -21595..-21635)
  for (let i = 0; i < 18; i++) {
    const cz = -1016 + i * 26;
    const jutX = -21598 - Math.sin(i * 0.9) * 7.5 - (i % 3) * 3.5;
    const cliffHeight = 46.5;
    const buttress = new THREE.Mesh(
      new THREE.BoxGeometry(24 + (i % 3) * 5, cliffHeight, 29),
      i % 4 === 0 ? sandstoneRockMat : cliffStrataMat
    );
    buttress.position.set(jutX, Y - cliffHeight * 0.5 + 0.3, cz);
    buttress.rotation.y = ((i % 5) - 2) * 0.08;
    rootGroup.add(buttress);

    // Mid-cliff rock terrace ledges & crevices
    const ledge = new THREE.Mesh(
      new THREE.BoxGeometry(14, 6.5, 22),
      i % 2 === 0 ? darkBasaltMat : sandstoneRockMat
    );
    ledge.position.set(jutX - 11, Y - 14 - (i % 3) * 5, cz);
    rootGroup.add(ledge);
  }

  // Natural Basalt Sea Arch & Cantilevered Pacific Skywalk at District 1 (x ~ -21606, z ~ -956)
  const archGroup = new THREE.Group();
  archGroup.position.set(-21612, Y, -956);
  const archNorthPillar = new THREE.Mesh(new THREE.BoxGeometry(16, 46, 12), cliffStrataMat);
  archNorthPillar.position.set(0, -23, -14);
  const archSouthPillar = new THREE.Mesh(new THREE.BoxGeometry(16, 46, 12), cliffStrataMat);
  archSouthPillar.position.set(0, -23, 14);
  const archSpan = new THREE.Mesh(new THREE.BoxGeometry(18, 9, 40), cliffStrataMat);
  archSpan.position.set(0, -4.5, 0);
  archGroup.add(archNorthPillar, archSouthPillar, archSpan);
  rootGroup.add(archGroup);

  // Cantilevered Glass Pacific Skywalk projecting out over the cliff edge at (-21594, Y, -956)
  const skywalkGroup = new THREE.Group();
  skywalkGroup.position.set(-21592, Y + 0.08, -956);
  const skywalkGlassFloor = new THREE.Mesh(new THREE.BoxGeometry(22, 0.28, 12), glassMat);
  const skywalkRailW = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.2, 12), glassMat);
  skywalkRailW.position.set(-10.8, 0.7, 0);
  const skywalkRailN = new THREE.Mesh(new THREE.BoxGeometry(22, 1.2, 0.3), glassMat);
  skywalkRailN.position.set(0, 0.7, -5.8);
  const skywalkRailS = new THREE.Mesh(new THREE.BoxGeometry(22, 1.2, 0.3), glassMat);
  skywalkRailS.position.set(0, 0.7, 5.8);
  skywalkGroup.add(skywalkGlassFloor, skywalkRailW, skywalkRailN, skywalkRailS);
  rootGroup.add(skywalkGroup);

  // Sheltered Pocket Cove Ledge, Smuggler's Basalt Sea Cave, Tidal Rock Pools & Timber Stairway (z ~ -805, Y = 42.4m)
  const coveGroup = new THREE.Group();
  coveGroup.position.set(-21602, WESTRIDGE_CENTER.coveBeachY, -805);
  const coveBeachDeck = new THREE.Mesh(new THREE.CylinderGeometry(18, 22, 0.8, 14), coveSandMat);
  coveBeachDeck.position.y = -0.4;
  const tidalPoolRim = new THREE.Mesh(new THREE.RingGeometry(4.5, 7.2, 14), darkBasaltMat);
  tidalPoolRim.rotation.x = -Math.PI / 2;
  tidalPoolRim.position.set(-3, 0.04, 4);
  const tidalPoolWater = new THREE.Mesh(new THREE.CircleGeometry(5.2, 14), tidalWaterMat);
  tidalPoolWater.rotation.x = -Math.PI / 2;
  tidalPoolWater.position.set(-3, 0.06, 4);
  // Sea Cave Hood carved into cliff face
  const caveLeftWall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.4, 2.4), darkBasaltMat);
  caveLeftWall.position.set(5, 2.2, -7);
  const caveRightWall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.4, 2.4), darkBasaltMat);
  caveRightWall.position.set(5, 2.2, 7);
  const caveRoof = new THREE.Mesh(new THREE.BoxGeometry(11, 1.8, 16.5), cliffStrataMat);
  caveRoof.position.set(5, 4.5, 0);
  coveGroup.add(coveBeachDeck, tidalPoolRim, tidalPoolWater, caveLeftWall, caveRightWall, caveRoof);
  rootGroup.add(coveGroup);

  // Stepped Timber Cliff Stairway connecting 46.0m Rim (-21588) down to 42.4m Cove Ledge (-21602)
  for (let s = 0; s < 10; s++) {
    const t = s / 9;
    const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 3.2), cedarTimberMat);
    stepMesh.position.set(-21588 - t * 13, Y - t * 3.6, -805);
    rootGroup.add(stepMesh);
  }

  // Offshore Basalt Sea Stacks & Foaming Ocean Surf Rings
  const seaStacks = [
    { x: -21646, z: -985, r: 9, h: 36 },
    { x: -21654, z: -925, r: 12, h: 42 },
    { x: -21648, z: -845, r: 8, h: 28 },
    { x: -21656, z: -740, r: 13, h: 39 },
    { x: -21644, z: -635, r: 10, h: 33 },
  ];
  const animatedFoamRings: THREE.Mesh[] = [];
  for (const st of seaStacks) {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(st.r * 0.55, st.r, st.h, 9), cliffStrataMat);
    stack.position.set(st.x, st.h * 0.5 - 1.0, st.z);
    rootGroup.add(stack);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(st.r * 0.45, st.r * 0.55, 1.4, 9), cliffMeadowMat);
    cap.position.set(st.x, st.h - 0.3, st.z);
    rootGroup.add(cap);
    const foam = new THREE.Mesh(new THREE.RingGeometry(st.r + 0.5, st.r + 4.2, 14), surfFoamMat);
    foam.rotation.x = -Math.PI / 2;
    foam.position.set(st.x, Y - 45.8, st.z);
    rootGroup.add(foam);
    animatedFoamRings.push(foam);
  }

  // ============================================================================
  // 2. CLIFFSIDE ROADS, STEEL SAFETY GUARDRAILS, TURNOUTS & COASTAL HIKING TRAILS
  // ============================================================================
  const roadWidth = WESTRIDGE_ROAD_CORRIDORS.halfWidth * 2;
  for (const rx of WESTRIDGE_ROAD_CORRIDORS.nsXs) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(roadWidth, 0.14, 464), asphaltMat);
    road.position.set(rx, Y + 0.02, WESTRIDGE_CENTER.z);
    road.receiveShadow = true;
    rootGroup.add(road);
    const centerLine = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 460), yellowStripeMat);
    centerLine.position.set(rx, Y + 0.03, WESTRIDGE_CENTER.z);
    rootGroup.add(centerLine);

    for (const side of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 464), sidewalkMat);
      sw.position.set(rx + side * (WESTRIDGE_ROAD_CORRIDORS.halfWidth + 1.3), Y + 0.05, WESTRIDGE_CENTER.z);
      rootGroup.add(sw);
    }
  }

  for (const rz of WESTRIDGE_ROAD_CORRIDORS.ewZs) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(430, 0.14, roadWidth), asphaltMat);
    road.position.set(-21380, Y + 0.025, rz);
    road.receiveShadow = true;
    rootGroup.add(road);
    const centerLine = new THREE.Mesh(new THREE.BoxGeometry(424, 0.165, 0.32), yellowStripeMat);
    centerLine.position.set(-21380, Y + 0.035, rz);
    rootGroup.add(centerLine);
  }

  // Continuous Cliff-Rim Safety Guardrail & Coastal Hiking Trail along x = -21586
  const rimTrail = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.14, 456), trailPathMat);
  rimTrail.position.set(-21584, Y + 0.03, WESTRIDGE_CENTER.z);
  rootGroup.add(rimTrail);

  const railBeam = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.32, 452), guardrailMat);
  railBeam.position.set(-21588.5, Y + 0.85, WESTRIDGE_CENTER.z);
  rootGroup.add(railBeam);
  for (let pz = -1020; pz <= -580; pz += 12) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.05, 0.28), darkSteelMat);
    post.position.set(-21588.5, Y + 0.52, pz);
    rootGroup.add(post);
  }

  // Scenic Viewpoint Parking Turnouts with white parking bay stripes
  for (const tz of [-950, -805, -654]) {
    const lot = new THREE.Mesh(new THREE.BoxGeometry(16, 0.15, 28), asphaltMat);
    lot.position.set(-21524, Y + 0.03, tz);
    rootGroup.add(lot);
    for (let b = -2; b <= 2; b++) {
      const bayLine = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.17, 0.24), whiteStripeMat);
      bayLine.position.set(-21526, Y + 0.04, tz + b * 5.2);
      rootGroup.add(bayLine);
    }
  }

  // ============================================================================
  // 3. TOWERING WESTRIDGE LIGHTHOUSE WITH ROTATING BEACON & 38 BUILDINGS
  // ============================================================================
  const lighthouseBeaconPivot = new THREE.Group();
  const lighthouseTowerGroup = new THREE.Group();
  lighthouseTowerGroup.position.set(-21474, Y, -956);
  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 6.4, 8, 16), darkBasaltMat);
  lhBase.position.y = 4;
  const lhMidWhite = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.2, 12, 16), lighthouseWhiteMat);
  lhMidWhite.position.y = 14;
  const lhBandRed = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 4.4, 7, 16), lighthouseRedMat);
  lhBandRed.position.y = 23.5;
  const lhTopWhite = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.9, 7, 16), lighthouseWhiteMat);
  lhTopWhite.position.y = 30.5;
  const lhGallery = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 1.2, 16), darkSteelMat);
  lhGallery.position.y = 34.4;
  const lhLanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 3.6, 14), glassMat);
  lhLanternGlass.position.y = 36.8;
  const lhCupola = new THREE.Mesh(new THREE.ConeGeometry(3.6, 2.8, 16), lighthouseRedMat);
  lhCupola.position.y = 40.0;
  lighthouseTowerGroup.add(lhBase, lhMidWhite, lhBandRed, lhTopWhite, lhGallery, lhLanternGlass, lhCupola);

  lighthouseBeaconPivot.position.set(0, 36.8, 0);
  const lensCore = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  const beamCone = new THREE.Mesh(
    new THREE.ConeGeometry(4.5, 26, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beamCone.rotation.z = Math.PI / 2;
  beamCone.position.x = -13.5;
  lighthouseBeaconPivot.add(lensCore, beamCone);
  lighthouseTowerGroup.add(lighthouseBeaconPivot);
  rootGroup.add(lighthouseTowerGroup);

  const buildStructure = (b: WestridgeBuildingSpec) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(b.x, Y, b.z);

    const winTex = createWindowTexture(b.facadeColor, b.accentColor);
    winTex.repeat.set(Math.max(1, Math.round(b.width / 10)), Math.max(1, b.floors));
    texturesToDispose.push(winTex);

    const wallMat = new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.72 });
    const solidWallMat = new THREE.MeshStandardMaterial({ color: b.facadeColor, roughness: 0.78 });
    const roofMat = new THREE.MeshStandardMaterial({ color: b.roofColor, roughness: 0.74 });
    const trimMat = new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.6 });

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

      // Balcony / ocean terrace along western facade
      const balcony = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, b.depth * 0.72), cedarTimberMat);
      balcony.position.set(-b.width / 2 - 1.1, 4.1, 0);
      const balconyRail = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.05, b.depth * 0.72), glassMat);
      balconyRail.position.set(-b.width / 2 - 2.15, 4.7, 0);
      bGroup.add(balcony, balconyRail);

      // Ground floor & 2F mezzanine slab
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

      // Furnished Interior Desk, Chairs & Display Counter
      const desk = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 1.3), warmWoodMat);
      desk.position.set(0, 0.55, -2.2);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.12), darkSteelMat);
      screen.position.set(-0.9, 1.35, -2.2);
      const sofa = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.85, 1.2), trimMat);
      sofa.position.set(b.width * 0.22, 0.45, 1.2);
      bGroup.add(desk, screen, sofa);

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

    // Architectural Roof Styles
    if (b.roofStyle === 'gable_stone') {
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
    } else if (b.roofStyle === 'lighthouse_dome' || b.roofStyle === 'watchtower') {
      const flat = new THREE.Mesh(new THREE.BoxGeometry(b.width + 1.2, 0.6, b.depth + 1.2), roofMat);
      flat.position.y = b.height + 0.3;
      const cupola = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.2, 3.2, 12), trimMat);
      cupola.position.y = b.height + 1.9;
      bGroup.add(flat, cupola);
    } else {
      const flatRoof = new THREE.Mesh(new THREE.BoxGeometry(b.width + 1.0, 0.55, b.depth + 1.0), roofMat);
      flatRoof.position.y = b.height + 0.28;
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(b.width + 1.3, 0.4, b.depth + 1.3), trimMat);
      parapet.position.y = b.height + 0.65;
      bGroup.add(flatRoof, parapet);
    }

    rootGroup.add(bGroup);
  };

  for (const b of ALL_WESTRIDGE_BUILDINGS) {
    buildStructure(b);
  }

  // ============================================================================
  // 4. ROUTE 1101 CLIFFSIDE HOPPER BUS SHELTERS
  // ============================================================================
  for (const stop of WESTRIDGE_BUS_STOPS) {
    const sGroup = new THREE.Group();
    sGroup.position.set(stop.pos.x, Y, stop.pos.z);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 2.2), darkSteelMat);
    canopy.position.y = 2.65;
    const backGlass = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.2, 0.12), glassMat);
    backGlass.position.set(0, 1.3, -0.95);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 0.55), cedarTimberMat);
    bench.position.set(0, 0.35, -0.55);
    const signPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.1, 8), darkSteelMat);
    signPole.position.set(2.3, 1.55, 0.7);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.65, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
    );
    signBoard.position.set(2.3, 2.8, 0.7);
    sGroup.add(canopy, backGlass, bench, signPole, signBoard);
    rootGroup.add(sGroup);
  }

  // ============================================================================
  // 5. MULTI-SPECIES COASTAL CLIFF VEGETATION (Monterey Cypress, Torrey Pine, Coastal Oak & Shrubs)
  // ============================================================================
  const cypressCanopyMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.86 });
  const torreyPineMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.88 });
  const coastalOakMat = new THREE.MeshStandardMaterial({ color: 0x365314, roughness: 0.88 });
  const coastalShrubMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.9 });

  let treeIndex = 0;
  for (let gx = -21576; gx <= -21182; gx += 28) {
    for (let gz = -1018; gz <= -582; gz += 28) {
      const tx = gx + ((treeIndex * 7) % 11) - 5;
      const tz = gz + ((treeIndex * 13) % 11) - 5;
      treeIndex++;
      if (!isClearOfWestridgeCorridors(tx, tz)) continue;
      if (treeIndex % 3 !== 0) continue;

      const species = treeIndex % 4;
      const tGroup = new THREE.Group();
      tGroup.position.set(tx, Y, tz);
      const scale = 0.85 + (treeIndex % 5) * 0.14;

      if (species === 0) {
        // Wind-sculpted Monterey Cypress (flat-topped tiered coastal crown)
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 3.8, 7), darkTimberMat);
        trunk.position.y = 1.9;
        trunk.rotation.z = 0.08;
        const pad1 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.2, 1.3, 8), cypressCanopyMat);
        pad1.position.set(0.3, 3.6, 0);
        const pad2 = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.7, 1.2, 8), cypressCanopyMat);
        pad2.position.set(0.5, 4.7, 0);
        tGroup.add(trunk, pad1, pad2);
      } else if (species === 1) {
        // Coastal Torrey Pine
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 4.2, 7), darkTimberMat);
        trunk.position.y = 2.1;
        const cone1 = new THREE.Mesh(new THREE.ConeGeometry(2.5, 4.4, 8), torreyPineMat);
        cone1.position.y = 4.6;
        const cone2 = new THREE.Mesh(new THREE.ConeGeometry(1.9, 3.6, 8), torreyPineMat);
        cone2.position.y = 6.6;
        tGroup.add(trunk, cone1, cone2);
      } else if (species === 2) {
        // Broadleaf Coastal Live Oak
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 3.0, 7), darkTimberMat);
        trunk.position.y = 1.5;
        const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 1), coastalOakMat);
        crown.scale.set(1.25, 0.82, 1.15);
        crown.position.y = 3.8;
        tGroup.add(trunk, crown);
      } else {
        // Hardy Cliffside Shrub & Lupine Cluster
        const bush1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3, 0), coastalShrubMat);
        bush1.scale.set(1.3, 0.7, 1.2);
        bush1.position.y = 0.7;
        const bush2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), cypressCanopyMat);
        bush2.position.set(1.1, 0.55, 0.6);
        tGroup.add(bush1, bush2);
      }

      tGroup.scale.setScalar(scale);
      rootGroup.add(tGroup);
    }
  }

  // ============================================================================
  // 6. COASTAL WILDLIFE (Soaring Peregrine Falcons, Cliff Gulls & Coastal Deer)
  // ============================================================================
  const soaringBirds: Array<{ group: THREE.Group; centerX: number; centerZ: number; radius: number; baseY: number; speed: number; phase: number }> = [];
  const birdMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const falconMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 });

  for (let i = 0; i < 8; i++) {
    const birdGroup = new THREE.Group();
    const isFalcon = i % 3 === 0;
    const mat = isFalcon ? falconMat : birdMat;
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.1, 6), mat);
    body.rotation.x = Math.PI / 2;
    const wings = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.42), mat);
    birdGroup.add(body, wings);
    const cx = -21585 - (i % 3) * 18;
    const cz = -960 + i * 52;
    const by = Y + 10 + (i % 4) * 4.5;
    birdGroup.position.set(cx, by, cz);
    rootGroup.add(birdGroup);
    soaringBirds.push({
      group: birdGroup,
      centerX: cx,
      centerZ: cz,
      radius: 14 + (i % 3) * 6,
      baseY: by,
      speed: 0.55 + (i % 3) * 0.15,
      phase: i * 1.1,
    });
  }

  return {
    group: rootGroup,
    hingeDoorMeshes,
    update(timeSec: number, dt: number) {
      // Rotate Lighthouse Fresnel beacon
      lighthouseBeaconPivot.rotation.y = timeSec * 0.85;

      // Pulse offshore sea stack surf foam rings
      for (let i = 0; i < animatedFoamRings.length; i++) {
        const s = 1.0 + Math.sin(timeSec * 1.8 + i * 1.3) * 0.07;
        animatedFoamRings[i].scale.set(s, s, 1);
      }

      // Soaring coastal gulls & peregrine falcons riding cliff updrafts
      for (let i = 0; i < soaringBirds.length; i++) {
        const b = soaringBirds[i];
        const ang = timeSec * b.speed + b.phase;
        b.group.position.x = b.centerX + Math.cos(ang) * b.radius;
        b.group.position.z = b.centerZ + Math.sin(ang) * b.radius;
        b.group.position.y = b.baseY + Math.sin(timeSec * 1.4 + b.phase) * 1.4;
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
