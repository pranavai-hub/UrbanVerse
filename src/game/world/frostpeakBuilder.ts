import * as THREE from 'three';
import {
  ALL_FROSTPEAK_BUILDINGS,
  FROSTPEAK_BUS_STOPS,
  FROSTPEAK_CENTER,
  FROSTPEAK_LANDMARK_BUILDINGS,
  GENERATED_FROSTPEAK_BUILDINGS,
} from './frostpeakMountains';
import { TrafficSignalHead } from './viceBayBuilder';

export interface FrostpeakSceneHandles {
  rootGroup: THREE.Group;
  windowMaterials: THREE.MeshStandardMaterial[];
  emissiveSignMaterials: THREE.MeshStandardMaterial[];
  streetLightBulbMaterial: THREE.MeshStandardMaterial;
  trafficSignals: TrafficSignalHead[];
  hingeDoorMeshes: Map<string, { pivot: THREE.Group; baseYaw: number; currentAngle: number }>;
  update: (elapsed: number, delta: number, playerX: number, playerZ: number, nightFactor: number) => void;
}

function createAlpineChaletTexture(
  timberHex: string,
  stoneHex: string,
  windowHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = timberHex;
    ctx.fillRect(0, 0, 256, 256);

    // Timber log horizontal grain
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    for (let y = 0; y < 180; y += 14) {
      ctx.fillRect(0, y, 256, 2);
    }

    // Alpine stone lower masonry
    ctx.fillStyle = stoneHex;
    ctx.fillRect(0, 176, 256, 80);
    ctx.strokeStyle = 'rgba(15,23,42,0.45)';
    ctx.lineWidth = 2;
    for (let sy = 176; sy < 256; sy += 20) {
      const off = (sy / 20) % 2 === 0 ? 0 : 16;
      for (let sx = -16; sx < 256; sx += 32) {
        ctx.strokeRect(sx + off, sy, 32, 20);
      }
    }

    // Warm chalet windows with alpine shutters
    for (let row = 0; row < 2; row++) {
      const wy = row === 0 ? 28 : 104;
      for (let col = 0; col < 3; col++) {
        const wx = 20 + col * 78;
        ctx.fillStyle = '#451a03';
        ctx.fillRect(wx - 6, wy - 4, 62, 54);
        ctx.fillStyle = windowHex;
        ctx.fillRect(wx, wy, 50, 46);
        ctx.fillStyle = '#451a03';
        ctx.fillRect(wx + 23, wy, 4, 46);
        ctx.fillRect(wx, wy + 21, 50, 4);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function createAlpineSnowGroundTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#dde7f0';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      const rx = (Math.sin(i * 17.3) * 0.5 + 0.5) * 256;
      const ry = (Math.cos(i * 29.1) * 0.5 + 0.5) * 256;
      ctx.fillStyle =
        i % 4 === 0
          ? 'rgba(248, 250, 252, 0.55)'
          : i % 4 === 1
          ? 'rgba(148, 163, 184, 0.22)'
          : i % 4 === 2
          ? 'rgba(186, 230, 253, 0.25)'
          : 'rgba(100, 116, 139, 0.16)';
      ctx.beginPath();
      ctx.arc(rx, ry, 4 + (i % 8), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function isClearOfFrostpeakCorridors(x: number, z: number): boolean {
  const nsRoads = [-11510, -11400, -11290];
  const ewRoads = [-9020, -8900, -8790, -8705];
  for (const rx of nsRoads) {
    if (Math.abs(x - rx) < 12) return false;
  }
  for (const rz of ewRoads) {
    if (Math.abs(z - rz) < 12) return false;
  }
  // Snowmelt River channel
  if (x >= -11360 && x <= -11330) return false;
  // Glacial Alpine Lake
  if (x >= -11278 && x <= -11176 && z >= -8974 && z <= -8838) return false;
  // Buildings
  for (const b of ALL_FROSTPEAK_BUILDINGS) {
    if (x >= b.minX - 5 && x <= b.maxX + 5 && z >= b.minZ - 5 && z <= b.maxZ + 5) {
      return false;
    }
  }
  return true;
}

export function buildFrostpeakMountains(
  scene: THREE.Scene,
  maxAnisotropy: number
): FrostpeakSceneHandles {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'FrostpeakMountainsPhase17';
  const Y = FROSTPEAK_CENTER.y; // 395.0 m alpine base plateau

  const windowMaterials: THREE.MeshStandardMaterial[] = [];
  const emissiveSignMaterials: THREE.MeshStandardMaterial[] = [];
  const trafficSignals: TrafficSignalHead[] = [];
  const hingeDoorMeshes = new Map<
    string,
    { pivot: THREE.Group; baseYaw: number; currentAngle: number }
  >();

  const streetLightBulbMaterial = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });

  // ============================================================================
  // 1. ALPINE BASE PLATEAU, SNOWFIELD, GLACIER ICE, HIGHLAND MEADOW & 567m SUMMIT PEAKS
  // ============================================================================
  const snowGroundTex = createAlpineSnowGroundTexture(maxAnisotropy);
  const plateauMat = new THREE.MeshStandardMaterial({
    map: snowGroundTex,
    roughness: 0.88,
    metalness: 0.04,
  });
  const plateauMesh = new THREE.Mesh(new THREE.PlaneGeometry(490, 490), plateauMat);
  plateauMesh.rotation.x = -Math.PI / 2;
  plateauMesh.position.set(FROSTPEAK_CENTER.x, Y - 0.02, FROSTPEAK_CENTER.z);
  plateauMesh.receiveShadow = true;
  rootGroup.add(plateauMesh);

  // Highland Meadow (District 12 SE) — hardy alpine grass & moss plateau patch
  const meadowMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.92 });
  const meadowPatch = new THREE.Mesh(new THREE.PlaneGeometry(118, 152), meadowMat);
  meadowPatch.rotation.x = -Math.PI / 2;
  meadowPatch.position.set(-11230, Y + 0.01, -8750);
  rootGroup.add(meadowPatch);

  // Pine Mountain Forest (District 11) — darker subalpine spruce needle floor
  const pineFloorMat = new THREE.MeshStandardMaterial({ color: 0x2f4f38, roughness: 0.94 });
  const pineFloor = new THREE.Mesh(new THREE.PlaneGeometry(108, 150), pineFloorMat);
  pineFloor.rotation.x = -Math.PI / 2;
  pineFloor.position.set(-11345, Y + 0.01, -8750);
  rootGroup.add(pineFloor);

  // Glacier & Ice Landscape (District 4 NE) — crystalline blue-white ice sheets & ridges
  const glacierIceMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.16,
    roughness: 0.22,
    metalness: 0.12,
  });
  const glacierField = new THREE.Mesh(new THREE.PlaneGeometry(114, 140), glacierIceMat);
  glacierField.rotation.x = -Math.PI / 2;
  glacierField.position.set(-11230, Y + 0.02, -9055);
  rootGroup.add(glacierField);

  // Sculpted Glacier Crevasse Ice Spires along NE rim
  const iceSpireMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.24,
    metalness: 0.15,
  });
  for (let i = 0; i < 8; i++) {
    const sx = -11210 + (i % 4) * 14;
    const sz = -9122 + Math.floor(i / 4) * 12;
    const sh = 7 + (i % 3) * 4.5;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(4.5, sh, 5), iceSpireMat);
    spire.position.set(sx, Y + sh * 0.45, sz);
    spire.rotation.y = i * 0.9;
    rootGroup.add(spire);
  }

  // Soaring Sculpted Frostpeak Summit Mountain Peaks rising around the plateau up to 567 m (+172 m!)
  const graniteMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.92,
    flatShading: true,
  });
  const snowCapMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.72,
    flatShading: true,
  });

  const summitPeaks: Array<{ x: number; z: number; radius: number; height: number }> = [
    // Main Frostpeak 567m Summit Peak directly northwest of Observatory
    { x: -11715, z: -9210, radius: 135, height: 172 },
    // High Alpine North Twin Ridge Peaks
    { x: -11530, z: -9245, radius: 118, height: 146 },
    { x: -11340, z: -9255, radius: 122, height: 154 },
    { x: -11155, z: -9215, radius: 126, height: 142 },
    // Western Rocky Cliff Crags
    { x: -11740, z: -8980, radius: 110, height: 128 },
    { x: -11735, z: -8760, radius: 105, height: 112 },
    // Eastern Glacier & Waterfall Cliff Ridge
    { x: -11075, z: -9040, radius: 112, height: 136 },
    { x: -11085, z: -8865, radius: 104, height: 118 },
  ];

  for (let i = 0; i < summitPeaks.length; i++) {
    const pk = summitPeaks[i];
    const rockCone = new THREE.Mesh(
      new THREE.ConeGeometry(pk.radius, pk.height, 7),
      graniteMat
    );
    rockCone.position.set(pk.x, Y + pk.height * 0.5 - 4, pk.z);
    rockCone.rotation.y = i * 0.72;
    rootGroup.add(rockCone);

    // Crisp snowcap on upper 48% of every peak
    const capH = pk.height * 0.48;
    const capR = pk.radius * 0.505;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(capR, capH, 7), snowCapMat);
    cap.position.set(pk.x, Y + pk.height - capH * 0.5 - 3.6, pk.z);
    cap.rotation.y = i * 0.72;
    rootGroup.add(cap);
  }

  // ============================================================================
  // 2. SNOWMELT ALPINE RIVER, GLACIAL ALPINE LAKE, ICE SHELVES & WATERFALL
  // ============================================================================
  const glacialWaterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.2,
    roughness: 0.14,
    metalness: 0.22,
    transparent: true,
    opacity: 0.88,
  });

  // Snowmelt River running North -> South along X = -11345
  const riverMesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 456), glacialWaterMat);
  riverMesh.rotation.x = -Math.PI / 2;
  riverMesh.position.set(-11345, Y + 0.04, -8900);
  rootGroup.add(riverMesh);

  // River gravel & snowy boulder banks
  const bankMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.94 });
  for (const bx of [-11354, -11336]) {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 456), bankMat);
    bank.position.set(bx, Y + 0.12, -8900);
    rootGroup.add(bank);
  }

  // Glacial Alpine Lake (X in [-11272, -11182], Z in [-8968, -8844])
  const lakeMesh = new THREE.Mesh(new THREE.PlaneGeometry(88, 122), glacialWaterMat);
  lakeMesh.rotation.x = -Math.PI / 2;
  lakeMesh.position.set(-11227, Y + 0.05, -8906);
  rootGroup.add(lakeMesh);

  // Floating translucent ice shelves on Glacial Alpine Lake
  const iceFloeMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.25,
    metalness: 0.08,
  });
  const iceFloes: THREE.Mesh[] = [];
  const floeCoords = [
    [-11210, -8942, 11, 7],
    [-11238, -8930, 8, 6],
    [-11202, -8886, 12, 8],
    [-11244, -8868, 9, 6],
  ];
  for (const [fx, fz, fw, fd] of floeCoords) {
    const floe = new THREE.Mesh(new THREE.BoxGeometry(fw, 0.26, fd), iceFloeMat);
    floe.position.set(fx, Y + 0.12, fz);
    rootGroup.add(floe);
    iceFloes.push(floe);
  }

  // Glacial Lake Timber Fishing Pier extending east from X = -11284 to -11258 at Z = -8900
  const timberDarkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.88 });
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(26, 0.35, 4.4), timberDarkMat);
  pierDeck.position.set(-11271, Y + 0.42, -8900);
  rootGroup.add(pierDeck);
  for (let px = -11282; px <= -11260; px += 5.5) {
    for (const pz of [-8901.8, -8898.2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 1.4, 6), timberDarkMat);
      post.position.set(px, Y + 0.35, pz);
      rootGroup.add(post);
    }
  }

  // Cascading Snowmelt Waterfall feeding Alpine Lake from the Eastern Cliff
  const cliffFace = new THREE.Mesh(new THREE.BoxGeometry(20, 32, 30), graniteMat);
  cliffFace.position.set(-11174, Y + 15, -8944);
  rootGroup.add(cliffFace);
  const waterfallMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.84,
    roughness: 0.18,
  });
  const waterfallCurtain = new THREE.Mesh(new THREE.PlaneGeometry(11, 30), waterfallMat);
  waterfallCurtain.rotation.y = -Math.PI / 2;
  waterfallCurtain.position.set(-11184.6, Y + 15, -8944);
  rootGroup.add(waterfallCurtain);

  const waterfallMistRing = new THREE.Mesh(
    new THREE.CylinderGeometry(7.5, 9.5, 0.4, 16),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45 })
  );
  waterfallMistRing.position.set(-11188, Y + 0.22, -8944);
  rootGroup.add(waterfallMistRing);

  // ============================================================================
  // 3. MOUNTAIN PASS ROADS, STONE ARCH BRIDGES, GUARDRAILS, TUNNEL PORTAL & SIGNALS
  // ============================================================================
  const mountainAsphaltMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.86 });
  const laneStripeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const guardrailMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.65,
    roughness: 0.35,
  });
  const stoneBridgeMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });

  // N-S Alpine Roads (X = -11510, -11400, -11290)
  for (const rx of [-11510, -11400, -11290]) {
    const rw = rx === -11400 ? 11.5 : 9.5;
    const road = new THREE.Mesh(new THREE.PlaneGeometry(rw, 466), mountainAsphaltMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(rx, Y + 0.06, -8900);
    rootGroup.add(road);

    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 460), laneStripeMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(rx, Y + 0.08, -8900);
    rootGroup.add(stripe);

    // Mountain Pass safety guardrails along western cliff road (-11510)
    if (rx === -11510) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.85, 452), guardrailMat);
      rail.position.set(rx - 5.4, Y + 0.45, -8900);
      rootGroup.add(rail);
    }
  }

  // E-W Alpine Roads (Z = -9020, -8900, -8790, -8705) + 4 Stone Arch River Bridges across X = -11345
  for (const rz of [-9020, -8900, -8790, -8705]) {
    const rw = rz === -8900 ? 11.0 : 9.2;
    const road = new THREE.Mesh(new THREE.PlaneGeometry(456, rw), mountainAsphaltMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(-11400, Y + 0.065, rz);
    rootGroup.add(road);

    // Stone Arch Bridge Deck & Parapets across Snowmelt River (X = -11345)
    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(24, 0.55, rw + 1.2), stoneBridgeMat);
    bridgeDeck.position.set(-11345, Y + 0.32, rz);
    rootGroup.add(bridgeDeck);

    for (const side of [-1, 1]) {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(24, 1.15, 0.65), stoneBridgeMat);
      parapet.position.set(-11345, Y + 0.95, rz + side * (rw * 0.5 + 0.35));
      rootGroup.add(parapet);
    }
  }

  // Sculpted Stone Mountain Tunnel Portal at Mountain Pass West Approach (X = -11622, Z = -8790)
  const tunnelGroup = new THREE.Group();
  tunnelGroup.position.set(-11622, Y, -8790);
  const portalStoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92 });
  const portalDarkMat = new THREE.MeshBasicMaterial({ color: 0x090d16 });
  for (const side of [-1, 1]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(5.5, 8.2, 2.8), portalStoneMat);
    pier.position.set(0, 4.1, side * 6.4);
    tunnelGroup.add(pier);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.0, 2.8, 16.0), portalStoneMat);
  lintel.position.set(0, 9.2, 0);
  tunnelGroup.add(lintel);
  const tunnelVoid = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 7.6), portalDarkMat);
  tunnelVoid.rotation.y = Math.PI / 2;
  tunnelVoid.position.set(-2.4, 3.8, 0);
  tunnelGroup.add(tunnelVoid);
  const tunnelSignMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.65,
  });
  emissiveSignMaterials.push(tunnelSignMat);
  const tunnelSign = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.0, 8.4), tunnelSignMat);
  tunnelSign.position.set(3.05, 9.2, 0);
  tunnelGroup.add(tunnelSign);
  rootGroup.add(tunnelGroup);

  // 3-Phase Alpine Traffic Signals at main intersections along X = -11400
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });
  for (const sigZ of [-9020, -8900, -8790]) {
    const sigGroup = new THREE.Group();
    sigGroup.position.set(-11400 + 7.5, Y, sigZ + 7.5);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 6.2, 8), poleMat);
    pole.position.y = 3.1;
    sigGroup.add(pole);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.9, 0.65), poleMat);
    box.position.y = 5.4;
    sigGroup.add(box);
    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.1 });
    const amberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.1 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.2 });
    const bulbGeo = new THREE.SphereGeometry(0.18, 8, 8);
    const rBulb = new THREE.Mesh(bulbGeo, redMat);
    rBulb.position.set(0, 5.95, 0.35);
    const aBulb = new THREE.Mesh(bulbGeo, amberMat);
    aBulb.position.set(0, 5.4, 0.35);
    const gBulb = new THREE.Mesh(bulbGeo, greenMat);
    gBulb.position.set(0, 4.85, 0.35);
    sigGroup.add(rBulb, aBulb, gBulb);
    rootGroup.add(sigGroup);
    trafficSignals.push({ group: sigGroup, axis: 'NS', redMat, amberMat, greenMat });
  }

  // Warm Alpine Street Lanterns along Mountain Village & Central Spine
  const lampOffsets = [-9060, -8980, -8935, -8865, -8820, -8750];
  for (const lz of lampOffsets) {
    for (const side of [-1, 1]) {
      const lx = -11400 + side * 7.8;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 5.4, 6), poleMat);
      post.position.set(lx, Y + 2.7, lz);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), streetLightBulbMaterial);
      bulb.position.set(lx, Y + 5.5, lz);
      rootGroup.add(post, bulb);
    }
  }

  // ============================================================================
  // 4. ANIMATED AERIAL CABLE-CAR GONDOLA SYSTEM (Lower Base Z = -8748 <-> Upper Summit Z = -9076)
  // ============================================================================
  const cableX = -11459;
  const cableStartZ = -8748;
  const cableEndZ = -9076;
  const cableHeightY = Y + 21.5;

  const steelPylonMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.7,
    roughness: 0.35,
  });
  const cableMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });

  // 3 Intermediate Steel Lattice Cable-Car Pylons positioned clear of E-W roads
  for (const pz of [-8812, -8920, -9004]) {
    const pylon = new THREE.Group();
    pylon.position.set(cableX, Y, pz);
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.46, 22, 6), steelPylonMat);
    legL.position.set(-1.6, 11, 0);
    legL.rotation.z = -0.07;
    const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.46, 22, 6), steelPylonMat);
    legR.position.set(1.6, 11, 0);
    legR.rotation.z = 0.07;
    const crossArm = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.75, 0.9), steelPylonMat);
    crossArm.position.set(0, 21.5, 0);
    pylon.add(legL, legR, crossArm);
    rootGroup.add(pylon);
  }

  // Dual Suspended Steel Haul Cables (Up-line & Down-line)
  const cableSpan = Math.abs(cableStartZ - cableEndZ);
  for (const cxOff of [-2.4, 2.4]) {
    const cableMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, cableSpan, 6),
      cableMat
    );
    cableMesh.rotation.x = Math.PI / 2;
    cableMesh.position.set(cableX + cxOff, cableHeightY, (cableStartZ + cableEndZ) * 0.5);
    rootGroup.add(cableMesh);
  }

  // Two Animated Red-and-Silver Alpine Gondola Cabins
  const gondolaRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.35,
    metalness: 0.25,
  });
  const gondolaGlassMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.35,
    roughness: 0.15,
    metalness: 0.4,
  });
  windowMaterials.push(gondolaGlassMat);

  function createGondolaCabin(): THREE.Group {
    const g = new THREE.Group();
    const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 6), steelPylonMat);
    hanger.position.y = -1.6;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.4, 3.6), steelPylonMat);
    roof.position.y = -3.3;
    const glassBand = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.3, 3.5), gondolaGlassMat);
    glassBand.position.y = -4.15;
    const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.25, 3.6), gondolaRedMat);
    lowerHull.position.y = -5.4;
    g.add(hanger, roof, glassBand, lowerHull);
    return g;
  }

  const gondolaUp = createGondolaCabin();
  gondolaUp.position.set(cableX - 2.4, cableHeightY, -8900);
  const gondolaDown = createGondolaCabin();
  gondolaDown.position.set(cableX + 2.4, cableHeightY, -8900);
  rootGroup.add(gondolaUp, gondolaDown);

  // ============================================================================
  // 5. 15 ENTERABLE MULTI-ROOM ALPINE BUILDINGS (Timber, Stone, Snow Roofs & Doors)
  // ============================================================================
  const chaletTex = createAlpineChaletTexture('#78350f', '#64748b', '#fde68a', maxAnisotropy);
  const researchTex = createAlpineChaletTexture('#e2e8f0', '#475569', '#bae6fd', maxAnisotropy);
  const stoneTex = createAlpineChaletTexture('#92400e', '#57534e', '#fef08a', maxAnisotropy);

  const interiorFloorMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.84 });
  const interiorWallMat = new THREE.MeshStandardMaterial({ color: 0xf5efe6, roughness: 0.9 });
  const doorWoodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.72 });
  const roofSnowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.68 });
  const roofSlateMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });

  for (const b of FROSTPEAK_LANDMARK_BUILDINGS) {
    const w = b.maxX - b.minX;
    const d = b.maxZ - b.minZ;
    const h = b.height;
    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const side = b.walkInDoor?.side ?? 'south';
    const isScience =
      b.id.includes('observatory') ||
      b.id.includes('glaciology') ||
      b.id.includes('ice_core') ||
      b.id.includes('clinic');

    const facadeMat = new THREE.MeshStandardMaterial({
      map: isScience ? researchTex : b.id.includes('tavern') || b.id.includes('village') ? stoneTex : chaletTex,
      roughness: 0.78,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.08,
    });
    windowMaterials.push(facadeMat);

    const bGroup = new THREE.Group();
    bGroup.position.set(cx, Y, cz);

    // Ground & Upper Mezzanine floor slabs
    const gSlab = new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, 0.25, d - 0.5), interiorFloorMat);
    gSlab.position.y = 0.12;
    bGroup.add(gSlab);

    const mezSlab = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.52, 0.28, d - 1.6),
      interiorFloorMat
    );
    mezSlab.position.set(side === 'east' ? -w * 0.22 : side === 'west' ? w * 0.22 : 0, 4.2, 0);
    bGroup.add(mezSlab);

    // 4 Exterior Walls (leaving a crisp 3.4m wide walk-in doorway on door side)
    const wallT = 0.55;
    const addWall = (wx: number, wz: number, ww: number, wd: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(ww, h, wd), facadeMat);
      m.position.set(wx, h * 0.5, wz);
      bGroup.add(m);
    };

    if (side === 'south') {
      addWall(0, -d * 0.5 + wallT * 0.5, w, wallT); // North solid
      addWall(-w * 0.5 + wallT * 0.5, 0, wallT, d); // West solid
      addWall(w * 0.5 - wallT * 0.5, 0, wallT, d); // East solid
      const segW = Math.max(1, (w - 3.6) * 0.5);
      addWall(-w * 0.5 + segW * 0.5, d * 0.5 - wallT * 0.5, segW, wallT);
      addWall(w * 0.5 - segW * 0.5, d * 0.5 - wallT * 0.5, segW, wallT);
      const lintelW = new THREE.Mesh(new THREE.BoxGeometry(3.8, h - 3.2, wallT), facadeMat);
      lintelW.position.set(0, 3.2 + (h - 3.2) * 0.5, d * 0.5 - wallT * 0.5);
      bGroup.add(lintelW);
    } else {
      addWall(0, d * 0.5 - wallT * 0.5, w, wallT); // South solid
      addWall(-w * 0.5 + wallT * 0.5, 0, wallT, d);
      addWall(w * 0.5 - wallT * 0.5, 0, wallT, d);
      const segW = Math.max(1, (w - 3.6) * 0.5);
      addWall(-w * 0.5 + segW * 0.5, -d * 0.5 + wallT * 0.5, segW, wallT);
      addWall(w * 0.5 - segW * 0.5, -d * 0.5 + wallT * 0.5, segW, wallT);
      const lintelW = new THREE.Mesh(new THREE.BoxGeometry(3.8, h - 3.2, wallT), facadeMat);
      lintelW.position.set(0, 3.2 + (h - 3.2) * 0.5, -d * 0.5 + wallT * 0.5);
      bGroup.add(lintelW);
    }

    // Steep Alpine Snow-Laden Roof + Stone Chimney
    const roofPeakH = isScience ? 3.2 : 5.4;
    const roofBase = new THREE.Mesh(new THREE.BoxGeometry(w + 1.8, 0.7, d + 1.8), roofSlateMat);
    roofBase.position.y = h + 0.35;
    bGroup.add(roofBase);

    const roofPitch = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(w, d) * 0.72, roofPeakH, 4),
      roofSnowMat
    );
    roofPitch.rotation.y = Math.PI * 0.25;
    roofPitch.position.y = h + 0.7 + roofPeakH * 0.5;
    bGroup.add(roofPitch);

    // Special Astronomical White Dome on Summit Observatory Roof
    if (b.id === 'bldg_fp_summit_observatory') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(8.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
        roofSnowMat
      );
      dome.position.set(0, h + 1.2, 0);
      bGroup.add(dome);
    }

    // Interior Reception Counter & Warm Hearth Partition
    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.15, 1.2), interiorWallMat);
    counter.position.set(0, 0.7, side === 'south' ? -d * 0.16 : d * 0.16);
    bGroup.add(counter);

    // Hinged Door Pivot
    const doorPivot = new THREE.Group();
    const doorZ = side === 'south' ? b.maxZ - 0.3 : b.minZ + 0.3;
    const doorX = b.walkInDoor!.x - 1.5;
    doorPivot.position.set(doorX, Y, doorZ);
    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(3.0, 3.0, 0.2), doorWoodMat);
    doorLeaf.position.set(1.5, 1.5, 0);
    doorPivot.add(doorLeaf);
    rootGroup.add(doorPivot);
    hingeDoorMeshes.set(`door_${b.id}`, { pivot: doorPivot, baseYaw: 0, currentAngle: 0 });

    rootGroup.add(bGroup);
  }

  // ============================================================================
  // 6. 23 DETAILED NON-BOX ALPINE STRUCTURES (Observatory Spire, Chalets, Hydro, Cabins)
  // ============================================================================
  for (const g of GENERATED_FROSTPEAK_BUILDINGS) {
    const w = g.maxX - g.minX;
    const d = g.maxZ - g.minZ;
    const h = g.height;
    const cx = (g.minX + g.maxX) * 0.5;
    const cz = (g.minZ + g.maxZ) * 0.5;

    const grp = new THREE.Group();
    grp.position.set(cx, Y, cz);

    if (g.id === 'fp_gen_observatory_dome_tower') {
      // Landmark 26m Astronomical Telescope Dome Tower
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(8.5, 10.2, 16, 14),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 })
      );
      base.position.y = 8;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(8.6, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
        roofSnowMat
      );
      dome.position.y = 16;
      const slit = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 8.2, 9.0),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
      );
      slit.position.set(0, 20.0, 3.6);
      grp.add(base, dome, slit);
    } else if (g.id.includes('cabin') || g.id.includes('chalet')) {
      // A-frame snow-roofed alpine timber cabin
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.9, h * 0.52, d * 0.88),
        new THREE.MeshStandardMaterial({ map: chaletTex, roughness: 0.8 })
      );
      base.position.y = h * 0.26;
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(w, d) * 0.72, h * 0.68, 4),
        roofSnowMat
      );
      roof.rotation.y = Math.PI * 0.25;
      roof.position.y = h * 0.52 + h * 0.34;
      grp.add(base, roof);
    } else {
      // Stone-and-timber alpine outbuilding with snow-capped roof
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.92, h * 0.72, d * 0.92),
        new THREE.MeshStandardMaterial({ color: g.color ?? '#94a3b8', roughness: 0.82 })
      );
      body.position.y = h * 0.36;
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.98, 0.8, d * 0.98),
        roofSnowMat
      );
      cap.position.y = h * 0.72 + 0.4;
      grp.add(body, cap);
    }

    rootGroup.add(grp);
  }

  // 4 Route 701 Alpine Shuttle Timber Shelters
  const shelterGlassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 0.32,
  });
  for (const stop of FROSTPEAK_BUS_STOPS) {
    const sh = new THREE.Group();
    sh.position.set(stop.pos.x - 2.6, Y, stop.pos.z - 2.2);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.32, 2.4), roofSnowMat);
    roof.position.y = 3.05;
    for (const px of [-2.1, 2.1]) {
      for (const pz of [-0.95, 0.95]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.0, 8), timberDarkMat);
        post.position.set(px, 1.5, pz);
        sh.add(post);
      }
    }
    const glassBack = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.1, 0.08), shelterGlassMat);
    glassBack.position.set(0, 1.55, -0.95);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 0.55), timberDarkMat);
    bench.position.set(0, 0.55, -0.45);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.45, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x38bdf8, emissiveIntensity: 0.55 })
    );
    sign.position.set(0, 2.75, 1.15);
    sh.add(roof, glassBack, bench, sign);
    rootGroup.add(sh);
  }

  // ============================================================================
  // 7. INSTANCED SNOW-DUSTED ALPINE CONIFERS & GRANITE BOULDERS
  // ============================================================================
  const treePositions: Array<{ x: number; z: number; scale: number }> = [];
  const rockPositions: Array<{ x: number; z: number; scale: number }> = [];

  for (let i = 0; i < 420; i++) {
    const rx = -11620 + ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * 440;
    const rz = -9120 + ((Math.sin(i * 78.233) * 19341.123) % 1 + 1) % 1 * 440;
    if (!isClearOfFrostpeakCorridors(rx, rz)) continue;
    // Denser snow-dusted pines in Pine Mountain Forest & lower slopes; granite boulders higher up
    if (rz < -8990 && i % 3 !== 0) {
      rockPositions.push({ x: rx, z: rz, scale: 1.0 + (i % 5) * 0.45 });
    } else if (i % 5 === 0) {
      rockPositions.push({ x: rx, z: rz, scale: 0.8 + (i % 4) * 0.35 });
    } else {
      treePositions.push({ x: rx, z: rz, scale: 0.85 + (i % 5) * 0.24 });
    }
  }

  const dummy = new THREE.Object3D();
  if (treePositions.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.45, 3.8, 6);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.92 });
    const pineGeo = new THREE.ConeGeometry(2.6, 8.2, 7);
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.88 });
    const snowTipGeo = new THREE.ConeGeometry(1.75, 3.6, 7);

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const pines = new THREE.InstancedMesh(pineGeo, pineMat, treePositions.length);
    const tips = new THREE.InstancedMesh(snowTipGeo, snowCapMat, treePositions.length);

    treePositions.forEach((tp, idx) => {
      dummy.position.set(tp.x, Y + 1.9 * tp.scale, tp.z);
      dummy.scale.setScalar(tp.scale);
      dummy.rotation.set(0, idx * 0.7, 0);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(tp.x, Y + 6.4 * tp.scale, tp.z);
      dummy.updateMatrix();
      pines.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(tp.x, Y + 8.9 * tp.scale, tp.z);
      dummy.updateMatrix();
      tips.setMatrixAt(idx, dummy.matrix);
    });
    trunks.instanceMatrix.needsUpdate = true;
    pines.instanceMatrix.needsUpdate = true;
    tips.instanceMatrix.needsUpdate = true;
    rootGroup.add(trunks, pines, tips);
  }

  if (rockPositions.length > 0) {
    const rockGeo = new THREE.DodecahedronGeometry(1.5, 0);
    const rocks = new THREE.InstancedMesh(rockGeo, graniteMat, rockPositions.length);
    rockPositions.forEach((rp, idx) => {
      dummy.position.set(rp.x, Y + 0.65 * rp.scale, rp.z);
      dummy.scale.set(rp.scale * 1.2, rp.scale * 0.78, rp.scale);
      dummy.rotation.set(idx * 0.3, idx * 1.1, 0);
      dummy.updateMatrix();
      rocks.setMatrixAt(idx, dummy.matrix);
    });
    rocks.instanceMatrix.needsUpdate = true;
    rootGroup.add(rocks);
  }

  // ============================================================================
  // 8. ANIMATED LOCAL ALPINE WILDLIFE (Mountain Goats, Alpine Eagles, Snow Foxes) & SNOWFLAKES
  // ============================================================================
  interface AlpineActor {
    group: THREE.Group;
    baseX: number;
    baseY: number;
    baseZ: number;
    orbitR: number;
    speed: number;
    phase: number;
    kind: 'goat' | 'eagle' | 'fox';
  }
  const alpineWildlife: AlpineActor[] = [];

  const goatCoatMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
  const eagleMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.7 });
  const foxMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.82 });

  // 4 Mountain Goats grazing near Rocky Cliff & Highland Meadow
  const goatSpots = [
    [-11560, -8910],
    [-11548, -8895],
    [-11235, -8750],
    [-11218, -8725],
  ];
  goatSpots.forEach(([gx, gz], i) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.75, 0.55), goatCoatMat);
    body.position.y = 0.85;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 0.38), goatCoatMat);
    head.position.set(0.7, 1.25, 0);
    const horns = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 5), hornMat);
    horns.position.set(0.72, 1.58, 0);
    g.add(body, head, horns);
    g.position.set(gx, Y, gz);
    rootGroup.add(g);
    alpineWildlife.push({
      group: g,
      baseX: gx,
      baseY: Y,
      baseZ: gz,
      orbitR: 7 + i * 2,
      speed: 0.22 + i * 0.04,
      phase: i * 1.4,
      kind: 'goat',
    });
  });

  // 3 Soaring Alpine Eagles circling Frostpeak Summit & Glacier
  for (let i = 0; i < 3; i++) {
    const e = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.3, 6), eagleMat);
    torso.rotation.x = Math.PI / 2;
    const wings = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 0.65), eagleMat);
    e.add(torso, wings);
    rootGroup.add(e);
    alpineWildlife.push({
      group: e,
      baseX: -11420 + i * 95,
      baseY: Y + 48 + i * 12,
      baseZ: -8960 + i * 55,
      orbitR: 55 + i * 18,
      speed: 0.34 - i * 0.04,
      phase: i * 2.1,
      kind: 'eagle',
    });
  }

  // 2 Mountain Foxes in Pine Mountain Forest
  for (let i = 0; i < 2; i++) {
    const f = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 0.38), foxMat);
    body.position.y = 0.45;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 5), foxMat);
    tail.rotation.z = Math.PI / 2;
    tail.position.set(-0.65, 0.52, 0);
    f.add(body, tail);
    rootGroup.add(f);
    alpineWildlife.push({
      group: f,
      baseX: -11320 - i * 55,
      baseY: Y,
      baseZ: -8748 + i * 24,
      orbitR: 9,
      speed: 0.42,
      phase: i * 3.0,
      kind: 'fox',
    });
  }

  // Subtle Drifting Alpine Snowflakes (active only near Frostpeak)
  const snowCount = 160;
  const snowPositions = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = FROSTPEAK_CENTER.x + (Math.sin(i * 41.3) * 0.5) * 420;
    snowPositions[i * 3 + 1] = Y + 2 + ((i * 1.73) % 52);
    snowPositions[i * 3 + 2] = FROSTPEAK_CENTER.z + (Math.cos(i * 23.7) * 0.5) * 420;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowPoints = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.55,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  rootGroup.add(snowPoints);

  scene.add(rootGroup);

  const update = (
    elapsed: number,
    delta: number,
    playerX: number,
    playerZ: number,
    nightFactor: number
  ) => {
    const dist = Math.hypot(playerX - FROSTPEAK_CENTER.x, playerZ - FROSTPEAK_CENTER.z);
    const visible = dist < 1250;
    if (rootGroup.visible !== visible) {
      rootGroup.visible = visible;
    }
    if (!visible) return;

    // Night illumination on chalets, tavern, and lanterns
    const winGlow = 0.08 + nightFactor * 0.72;
    for (const mat of windowMaterials) {
      mat.emissiveIntensity = winGlow;
    }
    streetLightBulbMaterial.emissiveIntensity = 0.35 + nightFactor * 1.15;

    // Smooth aerial cable-car gondola cycle between Lower Base (-8748) & Upper Summit (-9076)
    const tCycle = (Math.sin(elapsed * 0.16) + 1) * 0.5;
    gondolaUp.position.z = cableStartZ + (cableEndZ - cableStartZ) * tCycle;
    gondolaDown.position.z = cableEndZ + (cableStartZ - cableEndZ) * tCycle;
    gondolaUp.rotation.z = Math.sin(elapsed * 1.4) * 0.025;
    gondolaDown.rotation.z = Math.cos(elapsed * 1.3) * 0.025;

    // Gentle waterfall & ice floe bobbing
    waterfallMat.emissiveIntensity = 0.3 + Math.sin(elapsed * 5.2) * 0.1;
    waterfallMistRing.scale.setScalar(1 + Math.sin(elapsed * 3.1) * 0.06);
    for (let i = 0; i < iceFloes.length; i++) {
      iceFloes[i].position.y = Y + 0.12 + Math.sin(elapsed * 1.2 + i) * 0.03;
    }

    // Alpine wildlife motion
    for (const actor of alpineWildlife) {
      const ang = elapsed * actor.speed + actor.phase;
      const nx = actor.baseX + Math.cos(ang) * actor.orbitR;
      const nz = actor.baseZ + Math.sin(ang) * actor.orbitR;
      actor.group.position.set(
        nx,
        actor.kind === 'eagle' ? actor.baseY + Math.sin(elapsed * 1.5 + actor.phase) * 2.4 : actor.baseY,
        nz
      );
      actor.group.rotation.y = -ang;
    }

    // Gentle snow drift
    const posAttr = snowGeo.getAttribute('position') as THREE.BufferAttribute;
    const fallStep = Math.min(0.25, delta * 3.2);
    for (let i = 0; i < snowCount; i++) {
      let sy = posAttr.getY(i) - fallStep;
      if (sy < Y + 0.5) sy = Y + 52;
      posAttr.setY(i, sy);
    }
    posAttr.needsUpdate = true;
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
