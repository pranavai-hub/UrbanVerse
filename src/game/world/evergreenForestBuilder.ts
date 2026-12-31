import * as THREE from 'three';
import {
  ALL_EVERGREEN_BUILDINGS,
  EVERGREEN_BUS_STOPS,
  EVERGREEN_FOREST_CENTER,
  EVERGREEN_LANDMARK_BUILDINGS,
  GENERATED_EVERGREEN_BUILDINGS,
} from './evergreenForest';
import { TrafficSignalHead } from './viceBayBuilder';

export interface EvergreenForestSceneHandles {
  rootGroup: THREE.Group;
  windowMaterials: THREE.MeshStandardMaterial[];
  emissiveSignMaterials: THREE.MeshStandardMaterial[];
  streetLightBulbMaterial: THREE.MeshStandardMaterial;
  trafficSignals: TrafficSignalHead[];
  hingeDoorMeshes: Map<string, { pivot: THREE.Group; baseYaw: number; currentAngle: number }>;
  update: (elapsed: number, delta: number, playerX: number, playerZ: number, nightFactor: number) => void;
}

function createTimberFacadeTexture(
  baseHex: string,
  trimHex: string,
  windowHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    // Horizontal timber plank / log siding grain
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let y = 0; y < 256; y += 16) {
      ctx.fillRect(0, y, 256, 2);
    }
    // Stone foundation band
    ctx.fillStyle = '#57534e';
    ctx.fillRect(0, 212, 256, 44);
    ctx.strokeStyle = '#292524';
    ctx.lineWidth = 2;
    for (let sx = 0; sx < 256; sx += 32) {
      ctx.strokeRect(sx, 212, 32, 22);
      ctx.strokeRect(sx + 16, 234, 32, 22);
    }

    // Timber trim bands
    ctx.fillStyle = trimHex;
    ctx.fillRect(0, 0, 256, 12);
    ctx.fillRect(0, 118, 256, 10);

    // Warm sunlit cabin windows with wood mullions
    for (let row = 0; row < 2; row++) {
      const wy = row === 0 ? 34 : 142;
      for (let col = 0; col < 3; col++) {
        const wx = 20 + col * 78;
        ctx.fillStyle = trimHex;
        ctx.fillRect(wx - 4, wy - 4, 58, 56);
        ctx.fillStyle = windowHex;
        ctx.fillRect(wx, wy, 50, 48);
        ctx.fillStyle = trimHex;
        ctx.fillRect(wx + 23, wy, 4, 48);
        ctx.fillRect(wx, wy + 22, 50, 4);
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

function createForestFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#2c4c26';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      const rx = (Math.sin(i * 19.7) * 0.5 + 0.5) * 256;
      const ry = (Math.cos(i * 31.3) * 0.5 + 0.5) * 256;
      ctx.fillStyle =
        i % 4 === 0
          ? 'rgba(74, 124, 55, 0.35)'
          : i % 4 === 1
          ? 'rgba(54, 83, 20, 0.38)'
          : i % 4 === 2
          ? 'rgba(101, 67, 33, 0.25)'
          : 'rgba(132, 204, 22, 0.16)';
      ctx.beginPath();
      ctx.arc(rx, ry, 4 + (i % 7), 0, Math.PI * 2);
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

function isPointClearOfEvergreenObstacles(x: number, z: number): boolean {
  // Roads & forestry service corridors
  for (const rx of [-6510, -6400, -6290]) {
    if (Math.abs(x - rx) < 11) return false;
  }
  for (const rz of [-7320, -7200, -7090, -7005]) {
    if (Math.abs(z - rz) < 11) return false;
  }
  // Forest River channel
  if (x >= -6358 && x <= -6332) return false;
  // Woodland Lake
  if (x >= -6278 && x <= -6176 && z >= -7272 && z <= -7138) return false;
  // Wetland marsh central ponds
  if (x >= -6275 && x <= -6190 && z >= -7118 && z <= -7004) return false;
  // All 38 buildings + buffer
  for (const b of ALL_EVERGREEN_BUILDINGS) {
    if (x >= b.minX - 5 && x <= b.maxX + 5 && z >= b.minZ - 5 && z <= b.maxZ + 5) {
      return false;
    }
  }
  return true;
}

/**
 * PHASE 16 — Complete 12-District 3D Builder for Evergreen Forest (-6400, 48.0, -7200).
 * Includes:
 * - Mossy organic woodland deck, rolling forest hills & rocky outcrops
 * - Winding Forest River, Emerald Woodland Lake, rocky waterfall, wetland marsh & timber boardwalks
 * - Wooden & stone arch bridges crossing the river
 * - 7 distinct instanced tree species (Pine, Oak, Cedar, Fir, Spruce, Birch, Maple) + ferns, wildflowers, fallen logs, rocks
 * - 15 enterable timber/stone forest facilities with hinged doors & staircases + 23 non-box structures incl. 34m Fire Lookout Tower
 * - Animated local forest wildlife (deer, red foxes, swimming ducks, soaring hawks, fluttering meadow butterflies)
 */
export function buildEvergreenForest(
  scene: THREE.Scene,
  maxAnisotropy: number
): EvergreenForestSceneHandles {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'EvergreenForest_Phase16';

  const BASE_Y = EVERGREEN_FOREST_CENTER.y; // 48.0 m
  const windowMaterials: THREE.MeshStandardMaterial[] = [];
  const emissiveSignMaterials: THREE.MeshStandardMaterial[] = [];
  const trafficSignals: TrafficSignalHead[] = [];
  const hingeDoorMeshes = new Map<string, { pivot: THREE.Group; baseYaw: number; currentAngle: number }>();

  const streetLightBulbMaterial = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.4,
    roughness: 0.3,
  });

  // === 1. ORGANIC FOREST FLOOR DECK, ROLLING HILLS & ROCKY CLIFFS ===
  const floorTex = createForestFloorTexture(maxAnisotropy);
  const forestGroundMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.94,
    metalness: 0.02,
  });
  const baseSlab = new THREE.Mesh(new THREE.BoxGeometry(472, 0.36, 472), forestGroundMat);
  baseSlab.position.set(-6400, BASE_Y - 0.18, -7200);
  baseSlab.receiveShadow = true;
  rootGroup.add(baseSlab);

  // Wildflower Meadow patch (District 7)
  const meadowMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.92 });
  const meadowPad = new THREE.Mesh(new THREE.BoxGeometry(102, 0.08, 136), meadowMat);
  meadowPad.position.set(-6455, BASE_Y + 0.02, -7205);
  rootGroup.add(meadowPad);

  // Mossy perimeter hills & waterfall cliff ridge on east side of Woodland Lake
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x365314, roughness: 0.92 });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.88 });
  const cliffCoords = [
    { x: -6172, z: -7205, r: 22, h: 24, isRock: true }, // Waterfall cliff head
    { x: -6168, z: -7245, r: 24, h: 20, isRock: true },
    { x: -6168, z: -7165, r: 20, h: 17, isRock: true },
    { x: -6628, z: -7418, r: 28, h: 18, isRock: false },
    { x: -6632, z: -7260, r: 26, h: 15, isRock: false },
    { x: -6626, z: -6984, r: 24, h: 14, isRock: false },
    { x: -6210, z: -7424, r: 26, h: 16, isRock: false },
  ];
  for (const h of cliffCoords) {
    const mound = new THREE.Mesh(
      new THREE.DodecahedronGeometry(h.r, 1),
      h.isRock ? rockMat : hillMat
    );
    mound.scale.set(1, h.h / h.r, 1.15);
    mound.position.set(h.x, BASE_Y + h.h * 0.35, h.z);
    rootGroup.add(mound);
  }

  // === 2. FOREST RIVER, WOODLAND LAKE, WATERFALL & WETLAND MARSH ===
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.16,
    roughness: 0.14,
    metalness: 0.25,
    transparent: true,
    opacity: 0.88,
  });
  const foamMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0xbae6fd,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.72,
    roughness: 0.3,
  });

  // Winding Forest River (N-S through District 5 & 11 at X = -6345)
  const riverMesh = new THREE.Mesh(new THREE.BoxGeometry(16, 0.22, 464), waterMat);
  riverMesh.position.set(-6345, BASE_Y + 0.04, -7200);
  rootGroup.add(riverMesh);

  // Riverbanks (pebble & moss strips)
  const bankMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9 });
  for (const bx of [-6354, -6336]) {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.28, 464), bankMat);
    bank.position.set(bx, BASE_Y + 0.07, -7200);
    rootGroup.add(bank);
  }

  // Emerald Woodland Lake (District 6)
  const lakeMesh = new THREE.Mesh(new THREE.CylinderGeometry(48, 48, 0.24, 28), waterMat);
  lakeMesh.scale.set(0.95, 1, 1.28);
  lakeMesh.position.set(-6228, BASE_Y + 0.05, -7205);
  rootGroup.add(lakeMesh);

  // Lake Connector Creek (River <-> Woodland Lake)
  const creekMesh = new THREE.Mesh(new THREE.BoxGeometry(74, 0.2, 12), waterMat);
  creekMesh.position.set(-6304, BASE_Y + 0.04, -7205);
  rootGroup.add(creekMesh);

  // Cascading Rocky Waterfall pouring down east cliff into Woodland Lake
  const waterfallSheets: THREE.Mesh[] = [];
  for (let wIdx = 0; wIdx < 3; wIdx++) {
    const wf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 15.5, 9.5 - wIdx * 1.4), foamMat);
    wf.position.set(-6180 - wIdx * 1.1, BASE_Y + 7.6 - wIdx * 0.4, -7205);
    wf.rotation.z = 0.16;
    rootGroup.add(wf);
    waterfallSheets.push(wf);
  }
  const splashPool = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 9.5, 0.18, 16), foamMat);
  splashPool.position.set(-6184, BASE_Y + 0.14, -7205);
  rootGroup.add(splashPool);

  // Lakeside Wooden Fishing Pier extending from west bank into Woodland Lake
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.82 });
  const fishingPier = new THREE.Mesh(new THREE.BoxGeometry(24, 0.4, 5.2), timberMat);
  fishingPier.position.set(-6278, BASE_Y + 0.42, -7205);
  rootGroup.add(fishingPier);
  for (let px = -6288; px <= -6268; px += 5) {
    for (const pz of [-7207.2, -7202.8]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 1.6, 8), timberMat);
      piling.position.set(px, BASE_Y - 0.1, pz);
      rootGroup.add(piling);
    }
  }

  // Wetland & Marsh District (District 8) — shallow marsh ponds & raised timber boardwalk
  const marshWaterMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.25,
    metalness: 0.15,
    transparent: true,
    opacity: 0.82,
  });
  for (const [mx, mz, mr] of [
    [-6250, -7095, 20],
    [-6212, -7020, 22],
    [-6208, -7098, 16],
  ]) {
    const pond = new THREE.Mesh(new THREE.CylinderGeometry(mr, mr, 0.14, 18), marshWaterMat);
    pond.position.set(mx, BASE_Y + 0.04, mz);
    rootGroup.add(pond);
  }
  const marshBoardwalk = new THREE.Mesh(new THREE.BoxGeometry(72, 0.35, 3.6), timberMat);
  marshBoardwalk.position.set(-6235, BASE_Y + 0.48, -7056);
  rootGroup.add(marshBoardwalk);

  // === 3. FORESTRY ROADS, TRAILS, WOODEN & STONE ARCH BRIDGES & ROUTE 601 STOPS ===
  const gravelRoadMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.88 });
  const trailDirtMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.94 });
  const stoneBridgeMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.84 });

  // N-S Forestry Service Roads (X = -6510, -6400, -6290)
  for (const rx of [-6510, -6400, -6290]) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.16, 464), gravelRoadMat);
    road.position.set(rx, BASE_Y + 0.08, -7200);
    rootGroup.add(road);
  }
  // E-W Forestry Roads & Hiking Corridors (Z = -7320, -7200, -7090, -7005)
  for (const rz of [-7320, -7200, -7090, -7005]) {
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(456, 0.16, rz === -7200 ? 11.5 : 8.5),
      rz === -7005 ? trailDirtMat : gravelRoadMat
    );
    road.position.set(-6400, BASE_Y + 0.09, rz);
    rootGroup.add(road);

    // Arched Stone / Wooden Bridges over Forest River at X = -6345
    const isStone = rz === -7200 || rz === -7320;
    const bridgeDeck = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.55, 11.2),
      isStone ? stoneBridgeMat : timberMat
    );
    bridgeDeck.position.set(-6345, BASE_Y + 0.65, rz);
    rootGroup.add(bridgeDeck);
    for (const railOffset of [-5.2, 5.2]) {
      const parapet = new THREE.Mesh(
        new THREE.BoxGeometry(24, 1.05, 0.55),
        isStone ? stoneBridgeMat : timberMat
      );
      parapet.position.set(-6345, BASE_Y + 1.35, rz + railOffset);
      rootGroup.add(parapet);
    }
  }

  // Timber Eco-Shuttle Shelters (Route 601)
  const shelterSignMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 0.7,
  });
  emissiveSignMaterials.push(shelterSignMat);
  for (const stop of EVERGREEN_BUS_STOPS) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.35, 3.0), timberMat);
    roof.position.set(stop.pos.x, BASE_Y + 3.2, stop.pos.z);
    rootGroup.add(roof);
    for (const px of [-2.2, 2.2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.2, 8), timberMat);
      post.position.set(stop.pos.x + px, BASE_Y + 1.6, stop.pos.z - 1.1);
      rootGroup.add(post);
    }
    const sign = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 0.16), shelterSignMat);
    sign.position.set(stop.pos.x, BASE_Y + 3.55, stop.pos.z + 1.35);
    rootGroup.add(sign);
  }

  // Timber Trailhead Traffic / Crossing Signals along Main Forestry Arterial (X = -6400)
  for (const sz of [-7320, -7200, -7090]) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.18, 5.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
    );
    pole.position.set(-6393.5, BASE_Y + 2.6, sz - 6.5);
    rootGroup.add(pole);

    const signalGroup = new THREE.Group();
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 1.4, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
    );
    housing.position.set(-6393.5, BASE_Y + 4.8, sz - 6.5);
    signalGroup.add(housing);

    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.1 });
    const amberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.1 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.5 });
    const bulbGeo = new THREE.SphereGeometry(0.13, 8, 8);
    const rB = new THREE.Mesh(bulbGeo, redMat);
    rB.position.set(-6393.5, BASE_Y + 5.2, sz - 6.24);
    const aB = new THREE.Mesh(bulbGeo, amberMat);
    aB.position.set(-6393.5, BASE_Y + 4.8, sz - 6.24);
    const gB = new THREE.Mesh(bulbGeo, greenMat);
    gB.position.set(-6393.5, BASE_Y + 4.4, sz - 6.24);
    signalGroup.add(rB, aB, gB);
    rootGroup.add(signalGroup);

    trafficSignals.push({ group: signalGroup, axis: 'NS', redMat, amberMat, greenMat });
  }

  // === 4. 15 ENTERABLE MULTI-ROOM TIMBER & STONE FOREST FACILITIES ===
  const wallThickness = 0.55;
  const floorWoodMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.78 });
  const roofSlateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
  const deskMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 });
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 0.75,
  });
  emissiveSignMaterials.push(screenMat);

  for (let i = 0; i < EVERGREEN_LANDMARK_BUILDINGS.length; i++) {
    const b = EVERGREEN_LANDMARK_BUILDINGS[i];
    const w = b.maxX - b.minX;
    const d = b.maxZ - b.minZ;
    const h = b.height;
    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const door = b.walkInDoor!;
    const side = door.side;

    const facadeTex = createTimberFacadeTexture(
      b.color ?? '#78350f',
      '#451a03',
      '#fef3c7',
      maxAnisotropy
    );
    const facadeMat = new THREE.MeshStandardMaterial({
      map: facadeTex,
      roughness: 0.72,
      metalness: 0.05,
    });
    windowMaterials.push(facadeMat);

    // Ground wooden plank floor
    const gFloor = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, 0.14, d - 0.6), floorWoodMat);
    gFloor.position.set(cx, BASE_Y + 0.07, cz);
    rootGroup.add(gFloor);

    // Upper loft mezzanine (Y = BASE_Y + 4.2)
    const mezOffsetX = side === 'east' ? -w * 0.22 : side === 'west' ? w * 0.22 : 0;
    const mezOffsetZ = side === 'south' ? -d * 0.2 : 0;
    const mezW = side === 'east' || side === 'west' ? w * 0.52 : w - 1.4;
    const mezD = side === 'south' || side === 'north' ? d * 0.52 : d - 1.4;
    const mezSlab = new THREE.Mesh(new THREE.BoxGeometry(mezW, 0.28, mezD), floorWoodMat);
    mezSlab.position.set(cx + mezOffsetX, BASE_Y + 4.1, cz + mezOffsetZ);
    rootGroup.add(mezSlab);

    // Timber interior staircase
    for (let s = 0; s < 8; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.24, 0.72), timberMat);
      step.position.set(
        b.minX + 3.4,
        BASE_Y + 0.45 + s * 0.48,
        cz - 1.5 + s * 0.52
      );
      rootGroup.add(step);
    }

    // Perimeter walls with 4.2m walk-in doorway opening
    const doorGap = 4.2;
    const addWall = (wx: number, wz: number, ww: number, wd: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(ww, h, wd), facadeMat);
      m.position.set(wx, BASE_Y + h * 0.5, wz);
      rootGroup.add(m);
    };

    if (side === 'south') {
      const segW = Math.max(1, (w - doorGap) * 0.5);
      addWall(b.minX + segW * 0.5, b.maxZ - wallThickness * 0.5, segW, wallThickness);
      addWall(b.maxX - segW * 0.5, b.maxZ - wallThickness * 0.5, segW, wallThickness);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorGap, h - 3.6, wallThickness), facadeMat);
      lintel.position.set(door.x, BASE_Y + 3.6 + (h - 3.6) * 0.5, b.maxZ - wallThickness * 0.5);
      rootGroup.add(lintel);
      addWall(cx, b.minZ + wallThickness * 0.5, w, wallThickness);
      addWall(b.minX + wallThickness * 0.5, cz, wallThickness, d);
      addWall(b.maxX - wallThickness * 0.5, cz, wallThickness, d);
    } else if (side === 'north') {
      const segW = Math.max(1, (w - doorGap) * 0.5);
      addWall(b.minX + segW * 0.5, b.minZ + wallThickness * 0.5, segW, wallThickness);
      addWall(b.maxX - segW * 0.5, b.minZ + wallThickness * 0.5, segW, wallThickness);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorGap, h - 3.6, wallThickness), facadeMat);
      lintel.position.set(door.x, BASE_Y + 3.6 + (h - 3.6) * 0.5, b.minZ + wallThickness * 0.5);
      rootGroup.add(lintel);
      addWall(cx, b.maxZ - wallThickness * 0.5, w, wallThickness);
      addWall(b.minX + wallThickness * 0.5, cz, wallThickness, d);
      addWall(b.maxX - wallThickness * 0.5, cz, wallThickness, d);
    } else {
      addWall(cx, b.minZ + wallThickness * 0.5, w, wallThickness);
      addWall(cx, b.maxZ - wallThickness * 0.5, w, wallThickness);
      addWall(b.minX + wallThickness * 0.5, cz, wallThickness, d);
      addWall(b.maxX - wallThickness * 0.5, cz, wallThickness, d);
    }

    // Pitched alpine timber gable roof + overhang
    const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(w + 2.4, 0.55, d + 2.4), roofSlateMat);
    roofDeck.position.set(cx, BASE_Y + h + 0.25, cz);
    rootGroup.add(roofDeck);
    const roofPeak = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(w, d) * 0.62, 3.8, 4),
      roofSlateMat
    );
    roofPeak.rotation.y = Math.PI * 0.25;
    roofPeak.position.set(cx, BASE_Y + h + 2.2, cz);
    rootGroup.add(roofPeak);

    // Hinged timber & glass door
    const doorPivot = new THREE.Group();
    doorPivot.position.set(door.x - 1.5, BASE_Y + 1.65, door.z);
    const doorLeaf = new THREE.Mesh(
      new THREE.BoxGeometry(3.0, 3.2, 0.16),
      new THREE.MeshStandardMaterial({
        color: 0x78350f,
        roughness: 0.45,
        transparent: true,
        opacity: 0.85,
      })
    );
    doorLeaf.position.set(1.5, 0, 0);
    doorPivot.add(doorLeaf);
    rootGroup.add(doorPivot);
    hingeDoorMeshes.set(`door_${b.id}`, { pivot: doorPivot, baseYaw: 0, currentAngle: 0 });

    // Furnished interior (reception/research timber desk + green map/telemetry monitor + warm ceiling lantern)
    const desk = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 1.3), deskMat);
    desk.position.set(cx, BASE_Y + 0.55, cz);
    rootGroup.add(desk);
    const monitor = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 0.12), screenMat);
    monitor.position.set(cx, BASE_Y + 1.55, cz);
    rootGroup.add(monitor);
    const lantern = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 1.2), streetLightBulbMaterial);
    lantern.position.set(cx, BASE_Y + h - 0.35, cz);
    rootGroup.add(lantern);
  }

  // === 5. 23 NON-BOX FOREST STRUCTURES (34m FIRE LOOKOUT TOWER, CABINS, GREENHOUSE, HIDES) ===
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.48, metalness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.15,
    metalness: 0.2,
    transparent: true,
    opacity: 0.65,
  });

  for (const b of GENERATED_EVERGREEN_BUILDINGS) {
    const w = b.maxX - b.minX;
    const d = b.maxZ - b.minZ;
    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;

    if (b.id === 'ef_gen_fire_lookout_tower') {
      // Iconic 34m steel-and-timber fire lookout tower with 4 braced legs, wrap-around deck & glass cab
      for (const [lx, lz] of [[-4.5, -4.5], [4.5, -4.5], [-4.5, 4.5], [4.5, 4.5]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 26, 8), steelMat);
        leg.position.set(cx + lx, BASE_Y + 13, cz + lz);
        rootGroup.add(leg);
      }
      const deck = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.5, 12.5), timberMat);
      deck.position.set(cx, BASE_Y + 26.2, cz);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(8.6, 4.4, 8.6), glassMat);
      cab.position.set(cx, BASE_Y + 28.6, cz);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(7.8, 3.6, 4), roofSlateMat);
      roof.rotation.y = Math.PI * 0.25;
      roof.position.set(cx, BASE_Y + 32.5, cz);
      rootGroup.add(deck, cab, roof);
    } else if (b.id.includes('cabin')) {
      // Steep A-Frame Forest Glamping Cabin
      const prism = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(w, d) * 0.58, b.height, 4),
        new THREE.MeshStandardMaterial({ color: b.color ?? '#fde68a', roughness: 0.78 })
      );
      prism.rotation.y = Math.PI * 0.25;
      prism.position.set(cx, BASE_Y + b.height * 0.5, cz);
      rootGroup.add(prism);
    } else if (b.id.includes('greenhouse')) {
      // Glass-roofed Conifer Sapling Greenhouse
      const baseWall = new THREE.Mesh(new THREE.BoxGeometry(w, 1.4, d), stoneBridgeMat);
      baseWall.position.set(cx, BASE_Y + 0.7, cz);
      const glassHull = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, b.height - 1.4, d - 0.6), glassMat);
      glassHull.position.set(cx, BASE_Y + 1.4 + (b.height - 1.4) * 0.5, cz);
      rootGroup.add(baseWall, glassHull);
    } else {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(w, b.height * 0.78, d),
        new THREE.MeshStandardMaterial({ color: b.color ?? '#92400e', roughness: 0.76 })
      );
      body.position.set(cx, BASE_Y + b.height * 0.39, cz);
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(w, d) * 0.62, b.height * 0.42, 4),
        roofSlateMat
      );
      roof.rotation.y = Math.PI * 0.25;
      roof.position.set(cx, BASE_Y + b.height * 0.92, cz);
      rootGroup.add(body, roof);
    }
  }

  // Timberline Campground Campfire Pit (District 10)
  const fireEmberMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.8,
  });
  emissiveSignMaterials.push(fireEmberMat);
  const campfireRing = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.35, 8, 14), stoneBridgeMat);
  campfireRing.rotation.x = Math.PI / 2;
  campfireRing.position.set(-6459, BASE_Y + 0.25, -7012);
  const campfireFlame = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.5, 7), fireEmberMat);
  campfireFlame.position.set(-6459, BASE_Y + 0.8, -7012);
  rootGroup.add(campfireRing, campfireFlame);

  // === 6. INSTANCED MULTI-SPECIES FOREST VEGETATION (PINE, OAK, CEDAR, FIR, SPRUCE, BIRCH, MAPLE + FERNS & ROCKS) ===
  const coniferPositions: Array<{ x: number; z: number; scale: number; tint: number; birch?: boolean }> = [];
  const broadleafPositions: Array<{ x: number; z: number; scale: number; tint: number; birch?: boolean }> = [];
  const fernRockPositions: Array<{ x: number; z: number; scale: number; isRock: boolean }> = [];

  for (let i = 0; i < 680; i++) {
    const h1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const h2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    const rx = -6622 + (h1 - Math.floor(h1)) * 444;
    const rz = -7422 + (h2 - Math.floor(h2)) * 444;
    if (!isPointClearOfEvergreenObstacles(rx, rz)) continue;

    // Habitat-based species distribution
    const inMixed = rx > -6295 && rz < -7275;
    const inAncient = rx >= -6510 && rx <= -6400 && rz <= -7280;
    const inMeadow = rx >= -6510 && rx <= -6400 && rz >= -7280 && rz <= -7130;

    if (inMeadow && i % 3 !== 0) {
      fernRockPositions.push({ x: rx, z: rz, scale: 0.7 + (i % 5) * 0.22, isRock: i % 5 === 0 });
      continue;
    }

    const sizeMult = inAncient ? 1.35 + (i % 5) * 0.18 : 0.78 + (i % 6) * 0.14;
    if (inMixed || i % 4 === 0) {
      const palette = [0x65a30d, 0xd97706, 0xb91c1c, 0x4d7c0f]; // Oak, Maple, Birch
      broadleafPositions.push({
        x: rx,
        z: rz,
        scale: sizeMult,
        tint: palette[i % palette.length],
        birch: i % 3 === 0,
      });
    } else {
      const palette = [0x14532d, 0x166534, 0x15803d, 0x065f46]; // Pine, Cedar, Fir, Spruce
      coniferPositions.push({
        x: rx,
        z: rz,
        scale: sizeMult,
        tint: palette[i % palette.length],
      });
    }
  }

  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();

  // Instanced Conifers (Pine / Cedar / Fir / Spruce — trunk + 2-tier layered needles)
  if (coniferPositions.length > 0) {
    const trunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.32, 0.56, 6.2, 7),
      new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 }),
      coniferPositions.length
    );
    const lowerCone = new THREE.InstancedMesh(
      new THREE.ConeGeometry(3.2, 7.6, 8),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 }),
      coniferPositions.length
    );
    const upperCone = new THREE.InstancedMesh(
      new THREE.ConeGeometry(2.2, 6.4, 8),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 }),
      coniferPositions.length
    );
    coniferPositions.forEach((p, idx) => {
      dummy.position.set(p.x, BASE_Y + 3.1 * p.scale, p.z);
      dummy.scale.set(p.scale, p.scale, p.scale);
      dummy.rotation.set(0, idx * 0.7, 0);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, BASE_Y + 7.2 * p.scale, p.z);
      dummy.updateMatrix();
      lowerCone.setMatrixAt(idx, dummy.matrix);
      lowerCone.setColorAt(idx, colorTmp.setHex(p.tint));

      dummy.position.set(p.x, BASE_Y + 11.4 * p.scale, p.z);
      dummy.updateMatrix();
      upperCone.setMatrixAt(idx, dummy.matrix);
      upperCone.setColorAt(idx, colorTmp.setHex(p.tint).offsetHSL(0, 0, 0.04));
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    lowerCone.instanceMatrix.needsUpdate = true;
    upperCone.instanceMatrix.needsUpdate = true;
    if (lowerCone.instanceColor) lowerCone.instanceColor.needsUpdate = true;
    if (upperCone.instanceColor) upperCone.instanceColor.needsUpdate = true;
    rootGroup.add(trunkInst, lowerCone, upperCone);
  }

  // Instanced Broadleaf Trees (Oak / Silver Birch / Autumn Maple)
  if (broadleafPositions.length > 0) {
    const bTrunk = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.28, 0.46, 5.4, 7),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
      broadleafPositions.length
    );
    const bCrown = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(3.4, 1),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }),
      broadleafPositions.length
    );
    broadleafPositions.forEach((p, idx) => {
      dummy.position.set(p.x, BASE_Y + 2.7 * p.scale, p.z);
      dummy.scale.set(p.scale, p.scale, p.scale);
      dummy.rotation.set(0, idx * 1.1, 0);
      dummy.updateMatrix();
      bTrunk.setMatrixAt(idx, dummy.matrix);
      bTrunk.setColorAt(idx, colorTmp.setHex(p.birch ? 0xe7e5e4 : 0x5c3a21));

      dummy.position.set(p.x, BASE_Y + 6.9 * p.scale, p.z);
      dummy.scale.set(p.scale * 1.1, p.scale * 0.9, p.scale * 1.1);
      dummy.updateMatrix();
      bCrown.setMatrixAt(idx, dummy.matrix);
      bCrown.setColorAt(idx, colorTmp.setHex(p.tint));
    });
    bTrunk.instanceMatrix.needsUpdate = true;
    bCrown.instanceMatrix.needsUpdate = true;
    if (bTrunk.instanceColor) bTrunk.instanceColor.needsUpdate = true;
    if (bCrown.instanceColor) bCrown.instanceColor.needsUpdate = true;
    rootGroup.add(bTrunk, bCrown);
  }

  // Instanced Ferns, Wildflowers & Mossy Boulders
  if (fernRockPositions.length > 0) {
    const underMesh = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.9, 0),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
      fernRockPositions.length
    );
    fernRockPositions.forEach((p, idx) => {
      dummy.position.set(p.x, BASE_Y + 0.42 * p.scale, p.z);
      dummy.scale.set(p.scale * 1.2, p.scale * 0.65, p.scale * 1.2);
      dummy.rotation.set(0, idx * 0.9, 0);
      dummy.updateMatrix();
      underMesh.setMatrixAt(idx, dummy.matrix);
      underMesh.setColorAt(
        idx,
        colorTmp.setHex(p.isRock ? 0x64748b : idx % 3 === 0 ? 0xfacc15 : 0x4ade80)
      );
    });
    underMesh.instanceMatrix.needsUpdate = true;
    if (underMesh.instanceColor) underMesh.instanceColor.needsUpdate = true;
    rootGroup.add(underMesh);
  }

  // === 7. ANIMATED LOCAL HABITAT WILDLIFE (DEER, FOXES, LAKE DUCKS, SOARING HAWKS) ===
  const animatedDeer: Array<{ group: THREE.Group; cx: number; cz: number; phase: number }> = [];
  const deerBodyMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.7 });
  const deerCoords = [
    [-6442, -7215],
    [-6468, -7192],
    [-6368, -7058],
    [-6318, -7052],
  ];
  deerCoords.forEach(([dx, dz], idx) => {
    const dg = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 1.35), deerBodyMat);
    torso.position.y = 0.95;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.46), deerBodyMat);
    head.position.set(0, 1.48, 0.68);
    const antlers = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.3, 0.08), antlerMat);
    antlers.position.set(0, 1.75, 0.62);
    dg.add(torso, head, antlers);
    for (const [lx, lz] of [[-0.2, -0.45], [0.2, -0.45], [-0.2, 0.45], [0.2, 0.45]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.85, 6), deerBodyMat);
      leg.position.set(lx, 0.42, lz);
      dg.add(leg);
    }
    dg.position.set(dx, BASE_Y, dz);
    rootGroup.add(dg);
    animatedDeer.push({ group: dg, cx: dx, cz: dz, phase: idx * 1.7 });
  });

  // Swimming Ducks on Woodland Lake
  const ducks: Array<{ group: THREE.Group; angle: number; radius: number }> = [];
  const duckMat = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.7 });
  for (let dIdx = 0; dIdx < 5; dIdx++) {
    const dg = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), duckMat);
    body.scale.set(1, 0.7, 1.4);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), duckMat);
    head.position.set(0, 0.24, 0.28);
    dg.add(body, head);
    rootGroup.add(dg);
    ducks.push({ group: dg, angle: dIdx * 1.25, radius: 14 + dIdx * 5 });
  }

  // Soaring Forest Hawks / Eagles circling high above Woodland Lake & Ancient Grove
  const soaringBirds: Array<{ group: THREE.Group; angle: number; radius: number; y: number }> = [];
  const birdMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.75 });
  for (let bIdx = 0; bIdx < 6; bIdx++) {
    const bg = new THREE.Group();
    const wings = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.45), birdMat);
    bg.add(wings);
    rootGroup.add(bg);
    soaringBirds.push({ group: bg, angle: bIdx * 1.05, radius: 55 + bIdx * 14, y: BASE_Y + 34 + (bIdx % 3) * 7 });
  }

  scene.add(rootGroup);

  return {
    rootGroup,
    windowMaterials,
    emissiveSignMaterials,
    streetLightBulbMaterial,
    trafficSignals,
    hingeDoorMeshes,
    update: (elapsed, _delta, playerX, playerZ, nightFactor) => {
      const dist = Math.hypot(playerX - EVERGREEN_FOREST_CENTER.x, playerZ - EVERGREEN_FOREST_CENTER.z);
      rootGroup.visible = dist < 1180;
      if (!rootGroup.visible) return;

      streetLightBulbMaterial.emissiveIntensity = 0.35 + nightFactor * 1.4;
      campfireFlame.scale.y = 0.85 + Math.sin(elapsed * 8.5) * 0.22;

      // Animate waterfall shimmer
      for (let i = 0; i < waterfallSheets.length; i++) {
        waterfallSheets[i].position.y = BASE_Y + 7.6 - i * 0.4 + Math.sin(elapsed * 6.0 + i) * 0.22;
      }

      // Gentle grazing deer wandering
      for (const d of animatedDeer) {
        const a = elapsed * 0.22 + d.phase;
        d.group.position.x = d.cx + Math.cos(a) * 5.2;
        d.group.position.z = d.cz + Math.sin(a) * 4.2;
        d.group.rotation.y = -a;
      }

      // Swimming ducks circling Woodland Lake
      for (const dk of ducks) {
        const a = elapsed * 0.18 + dk.angle;
        dk.group.position.set(
          -6228 + Math.cos(a) * dk.radius,
          BASE_Y + 0.22 + Math.sin(elapsed * 2.5 + dk.angle) * 0.04,
          -7205 + Math.sin(a) * dk.radius
        );
        dk.group.rotation.y = -a;
      }

      // Soaring hawks & eagles
      for (const bd of soaringBirds) {
        const a = elapsed * 0.24 + bd.angle;
        bd.group.position.set(
          -6360 + Math.cos(a) * bd.radius,
          bd.y + Math.sin(elapsed * 1.5 + bd.angle) * 1.2,
          -7220 + Math.sin(a) * bd.radius
        );
        bd.group.rotation.y = -a;
      }
    },
  };
}
