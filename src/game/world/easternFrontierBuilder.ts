import * as THREE from 'three';
import {
  ALL_EASTERN_FRONTIER_BUILDINGS,
  EASTERN_FRONTIER_BUS_STOPS,
  EASTERN_FRONTIER_CENTER,
  EASTERN_FRONTIER_ROAD_CORRIDORS,
  EASTERN_FRONTIER_WATER_ZONES,
  EasternFrontierBuildingSpec,
  EasternFrontierOperationsEngine,
} from './easternFrontier';

export interface EasternFrontierHandle {
  group: THREE.Group;
  hingeDoorMeshes: Map<string, { pivot: THREE.Group; openAngle: number; closedAngle: number; isOpen: boolean }>;
  update: (timeSec: number, dt: number, ops?: EasternFrontierOperationsEngine) => void;
  dispose: () => void;
}

function createFrontierClapboardTexture(facadeHex: string, accentHex: string): THREE.Texture {
  if (typeof document === 'undefined') {
    const fallback = new THREE.DataTexture(new Uint8Array([228, 216, 195, 255]), 1, 1);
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
    // Horizontal timber clapboard siding & stone foundation courses
    ctx.fillStyle = 'rgba(30, 27, 24, 0.08)';
    for (let y = 0; y < 220; y += 16) {
      ctx.fillRect(0, y, 256, 2);
    }
    // Stone / brick base skirting
    ctx.fillStyle = '#57534e';
    ctx.fillRect(0, 224, 256, 32);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 256, 14);
    ctx.fillRect(0, 218, 256, 6);
    // Framed rustic sash windows
    for (let c = 0; c < 4; c++) {
      const wx = 18 + c * 60;
      ctx.fillStyle = accentHex;
      ctx.fillRect(wx - 3, 44, 38, 52);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(wx, 48, 32, 44);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(wx + 15, 48, 2, 44);
      ctx.fillRect(wx, 69, 32, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function isClearForFrontierProps(x: number, z: number): boolean {
  for (const rx of EASTERN_FRONTIER_ROAD_CORRIDORS.nsXs) {
    if (Math.abs(x - rx) < EASTERN_FRONTIER_ROAD_CORRIDORS.halfWidth + 4.5) return false;
  }
  for (const rz of EASTERN_FRONTIER_ROAD_CORRIDORS.ewZs) {
    if (Math.abs(z - rz) < EASTERN_FRONTIER_ROAD_CORRIDORS.halfWidth + 4.5) return false;
  }
  for (const wz of EASTERN_FRONTIER_WATER_ZONES) {
    if (x >= wz.minX - 4 && x <= wz.maxX + 4 && z >= wz.minZ - 4 && z <= wz.maxZ + 4) {
      return false;
    }
  }
  for (let i = 0; i < ALL_EASTERN_FRONTIER_BUILDINGS.length; i++) {
    const b = ALL_EASTERN_FRONTIER_BUILDINGS[i];
    if (x >= b.minX - 5.5 && x <= b.maxX + 5.5 && z >= b.minZ - 5.5 && z <= b.maxZ + 5.5) {
      return false;
    }
  }
  return true;
}

function frontierHash(x: number, z: number, salt: number): number {
  let n = Math.imul(Math.round(x) + 313, 374761393) + Math.imul(Math.round(z) + 911, 668265263) + Math.imul(salt, 1274126177);
  n = (n ^ (n >>> 13)) >>> 0;
  return (n >>> 0) / 4294967296;
}

export function buildEasternFrontier(): EasternFrontierHandle {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'EasternFrontier_Phase27_Redevelopment';

  const Y = EASTERN_FRONTIER_CENTER.y; // 4.5m
  const WATER_Y = EASTERN_FRONTIER_CENTER.waterSurfaceY; // 4.18m
  const hingeDoorMeshes = new Map<
    string,
    { pivot: THREE.Group; openAngle: number; closedAngle: number; isOpen: boolean }
  >();
  const texturesToDispose: THREE.Texture[] = [];

  // Shared materials (roughness >= 0.25 except water/glass)
  const grasslandMat = new THREE.MeshStandardMaterial({ color: 0x4d7c2b, roughness: 0.92, metalness: 0.02 });
  const meadowMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.9, metalness: 0.02 });
  const graniteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88, metalness: 0.06 });
  const warmStoneMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9, metalness: 0.04 });
  const gravelRoadMat = new THREE.MeshStandardMaterial({ color: 0x8a7963, roughness: 0.9, metalness: 0.03 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x262e3d, roughness: 0.84, metalness: 0.08 });
  const yellowLineMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 });
  const boardwalkMat = new THREE.MeshStandardMaterial({ color: 0x9a6b3e, roughness: 0.82 });
  const darkTimberMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 });
  const whiteTrimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.62 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.65 });
  const sawSteelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.85 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.16,
    metalness: 0.24,
    transparent: true,
    opacity: 0.84,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    roughness: 0.14,
    metalness: 0.25,
    transparent: true,
    opacity: 0.56,
  });

  // 1. Base Natural Terrain Pad (X: 170..670, Z: 3360..3840) + Natural Hills & Granite Outcrops
  const groundSlab = new THREE.Mesh(new THREE.BoxGeometry(512, 0.28, 492), grasslandMat);
  groundSlab.position.set(EASTERN_FRONTIER_CENTER.x, Y - 0.14, EASTERN_FRONTIER_CENTER.z);
  groundSlab.receiveShadow = true;
  rootGroup.add(groundSlab);

  // North Prairie Meadow Patch & Village Common Lawn (polygon-offset safe elevation +0.025m)
  const northMeadow = new THREE.Mesh(new THREE.BoxGeometry(116, 0.08, 140), meadowMat);
  northMeadow.position.set(232, Y + 0.015, 3440);
  northMeadow.receiveShadow = true;
  const villageGreen = new THREE.Mesh(new THREE.BoxGeometry(108, 0.08, 130), meadowMat);
  villageGreen.position.set(358, Y + 0.015, 3760);
  villageGreen.receiveShadow = true;
  rootGroup.add(northMeadow, villageGreen);

  // Granite Ridge Layered Hills (District 4) & Southeastern Scenic Lookout Knoll (District 12)
  const ridgeSteps = [
    { x: 632, z: 3440, w: 66, h: 4.5, d: 120, yOff: 2.2 },
    { x: 644, z: 3432, w: 40, h: 4.2, d: 84, yOff: 6.2 },
    { x: 652, z: 3426, w: 24, h: 3.8, d: 52, yOff: 9.8 },
    { x: 604, z: 3748, w: 96, h: 2.4, d: 112, yOff: 1.1 },
    { x: 626, z: 3772, w: 54, h: 3.4, d: 68, yOff: 3.4 },
  ];
  for (const rs of ridgeSteps) {
    const mound = new THREE.Mesh(new THREE.BoxGeometry(rs.w, rs.h, rs.d), graniteMat);
    mound.position.set(rs.x, Y + rs.yOff - 0.1, rs.z);
    mound.receiveShadow = true;
    rootGroup.add(mound);
  }

  // 2. Clearwater Stream & Mirror Pond Water Zones + Shoreline Stones + Wooden Dock + Bridge
  const waterMeshes: THREE.Mesh[] = [];
  for (const wz of EASTERN_FRONTIER_WATER_ZONES) {
    const w = wz.maxX - wz.minX;
    const d = wz.maxZ - wz.minZ;
    const cx = (wz.minX + wz.maxX) * 0.5;
    const cz = (wz.minZ + wz.maxZ) * 0.5;
    const bed = new THREE.Mesh(new THREE.BoxGeometry(w + 2, 0.4, d + 2), warmStoneMat);
    bed.position.set(cx, WATER_Y - 0.32, cz);
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), waterMat);
    sheet.position.set(cx, WATER_Y, cz);
    rootGroup.add(bed, sheet);
    waterMeshes.push(sheet);
  }

  // Timber Footbridge spanning Clearwater Stream at x = 486, z = 3453
  const streamBridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.42, 31), boardwalkMat);
  streamBridgeDeck.position.set(486, Y + 0.48, 3453);
  rootGroup.add(streamBridgeDeck);
  for (const sideX of [-2.4, 2.4]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.95, 31), darkTimberMat);
    rail.position.set(486 + sideX, Y + 1.05, 3453);
    rootGroup.add(rail);
  }

  // Mirror Pond Timber Fishing Pier at x = 245, z = 3726..3744
  const fishingPier = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.38, 22), boardwalkMat);
  fishingPier.position.set(245, Y + 0.34, 3736);
  rootGroup.add(fishingPier);
  for (const px of [243.1, 246.9]) {
    for (let pz = 3727; pz <= 3745; pz += 6) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 1.8, 6), darkTimberMat);
      post.position.set(px, Y + 0.15, pz);
      rootGroup.add(post);
    }
  }

  // 3. Roads, Gravel Country Tracks & Boardwalk Sidewalks
  for (const rx of EASTERN_FRONTIER_ROAD_CORRIDORS.nsXs) {
    const isMainHwy = rx === 420;
    const roadW = isMainHwy ? 15.5 : 12.0;
    const roadMesh = new THREE.Mesh(
      new THREE.BoxGeometry(roadW, 0.14, 480),
      isMainHwy ? asphaltMat : gravelRoadMat
    );
    roadMesh.position.set(rx, Y + 0.03, EASTERN_FRONTIER_CENTER.z);
    roadMesh.receiveShadow = true;
    rootGroup.add(roadMesh);
    if (isMainHwy) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.025, 476), yellowLineMat);
      stripe.position.set(rx, Y + 0.105, EASTERN_FRONTIER_CENTER.z);
      rootGroup.add(stripe);
    }
  }
  for (const rz of EASTERN_FRONTIER_ROAD_CORRIDORS.ewZs) {
    const isCommercial = rz === 3600;
    const roadW = isCommercial ? 14.5 : 11.5;
    const roadMesh = new THREE.Mesh(
      new THREE.BoxGeometry(496, 0.14, roadW),
      isCommercial ? asphaltMat : gravelRoadMat
    );
    roadMesh.position.set(EASTERN_FRONTIER_CENTER.x, Y + 0.035, rz);
    roadMesh.receiveShadow = true;
    rootGroup.add(roadMesh);
    if (isCommercial) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(492, 0.025, 0.24), yellowLineMat);
      stripe.position.set(EASTERN_FRONTIER_CENTER.x, Y + 0.11, rz);
      rootGroup.add(stripe);
      // Covered frontier timber boardwalk along commercial block [304..536]
      for (const sideZ of [3589, 3611]) {
        const bw = new THREE.Mesh(new THREE.BoxGeometry(232, 0.18, 3.6), boardwalkMat);
        bw.position.set(420, Y + 0.09, sideZ);
        rootGroup.add(bw);
      }
    }
  }

  // 4. All 38 Eastern Frontier Buildings (15 Enterable Landmarks w/ Interiors + 23 Rural/Outpost Support Structures)
  const buildFrontierStructure = (spec: EasternFrontierBuildingSpec) => {
    const bGroup = new THREE.Group();
    const w = spec.maxX - spec.minX;
    const d = spec.maxZ - spec.minZ;
    const h = spec.height;
    const cx = (spec.minX + spec.maxX) * 0.5;
    const cz = (spec.minZ + spec.maxZ) * 0.5;

    const tex = createFrontierClapboardTexture(spec.facadeHex, spec.accentHex);
    tex.repeat.set(Math.max(1, Math.round(w / 8)), Math.max(1, Math.round(h / 5)));
    texturesToDispose.push(tex);
    const wallMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.08 });
    const trimMat = new THREE.MeshStandardMaterial({ color: spec.accentHex, roughness: 0.55, metalness: 0.15 });

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.34, d + 0.8), warmStoneMat);
    plinth.position.set(cx, Y + 0.17, cz);
    bGroup.add(plinth);

    if (spec.enterable && spec.walkInDoor) {
      const side = spec.walkInDoor.side;
      const wallT = 0.42;
      const doorW = 3.4;
      const doorH = 3.2;

      const floor = new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, 0.14, d - 0.5), boardwalkMat);
      floor.position.set(cx, Y + 0.09, cz);
      const ceiling = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.38, d + 0.4), trimMat);
      ceiling.position.set(cx, Y + h, cz);
      bGroup.add(floor, ceiling);

      const addWall = (wx: number, wz: number, ww: number, wd: number) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(ww, h, wd), wallMat);
        m.position.set(wx, Y + h * 0.5, wz);
        m.castShadow = true;
        bGroup.add(m);
      };
      const addDoorWall = (wx: number, wz: number, totalLen: number, isNS: boolean) => {
        const seg = Math.max(1, (totalLen - doorW) * 0.5);
        if (isNS) {
          addWall(wx - (doorW * 0.5 + seg * 0.5), wz, seg, wallT);
          addWall(wx + (doorW * 0.5 + seg * 0.5), wz, seg, wallT);
          const transom = new THREE.Mesh(new THREE.BoxGeometry(doorW, Math.max(0.8, h - doorH), wallT), wallMat);
          transom.position.set(wx, Y + doorH + (h - doorH) * 0.5, wz);
          bGroup.add(transom);
        } else {
          addWall(wx, wz - (doorW * 0.5 + seg * 0.5), wallT, seg);
          addWall(wx, wz + (doorW * 0.5 + seg * 0.5), wallT, seg);
          const transom = new THREE.Mesh(new THREE.BoxGeometry(wallT, Math.max(0.8, h - doorH), doorW), wallMat);
          transom.position.set(wx, Y + doorH + (h - doorH) * 0.5, wz);
          bGroup.add(transom);
        }
      };

      if (side === 'north') addDoorWall(cx, spec.minZ + wallT * 0.5, w, true);
      else addWall(cx, spec.minZ + wallT * 0.5, w, wallT);

      if (side === 'south') addDoorWall(cx, spec.maxZ - wallT * 0.5, w, true);
      else addWall(cx, spec.maxZ - wallT * 0.5, w, wallT);

      if (side === 'west') addDoorWall(spec.minX + wallT * 0.5, cz, d, false);
      else addWall(spec.minX + wallT * 0.5, cz, wallT, d);

      if (side === 'east') addDoorWall(spec.maxX - wallT * 0.5, cz, d, false);
      else addWall(spec.maxX - wallT * 0.5, cz, wallT, d);

      // Hinged walk-in door leaf
      const pivot = new THREE.Group();
      const dx = spec.walkInDoor.x;
      const dz = spec.walkInDoor.z;
      const isNS = side === 'north' || side === 'south';
      pivot.position.set(isNS ? dx - 1.35 : dx, Y, isNS ? dz : dz - 1.35);
      const leaf = new THREE.Mesh(
        new THREE.BoxGeometry(isNS ? 2.6 : 0.14, 3.0, isNS ? 0.14 : 2.6),
        glassMat
      );
      leaf.position.set(isNS ? 1.3 : 0, 1.5, isNS ? 0 : 1.3);
      pivot.add(leaf);
      bGroup.add(pivot);
      hingeDoorMeshes.set(`door_${spec.id}`, {
        pivot,
        closedAngle: 0,
        openAngle: Math.PI * 0.48,
        isOpen: false,
      });

      if ((spec.floors ?? 1) >= 2) {
        const mez = new THREE.Mesh(new THREE.BoxGeometry(w * 0.52, 0.2, d * 0.72), boardwalkMat);
        mez.position.set(cx, Y + 4.15, cz);
        bGroup.add(mez);
      }

      // Interior wooden counter/table
      const desk = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.95, 1.2), darkTimberMat);
      desk.position.set(cx, Y + 0.55, cz);
      bGroup.add(desk);
    } else if (spec.archetype === 'granary_silo' && spec.id === 'bldg_efr_sup_water_tower') {
      // Distinct 4-leg Municipal Elevated Water Tower
      for (const sx of [-w * 0.32, w * 0.32]) {
        for (const sz of [-d * 0.32, d * 0.32]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, h * 0.65, 8), ironMat);
          leg.position.set(cx + sx, Y + h * 0.325, cz + sz);
          bGroup.add(leg);
        }
      }
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * 0.42, h * 0.32, 16), whiteTrimMat);
      tank.position.set(cx, Y + h * 0.78, cz);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.43, w * 0.43, 0.9, 16), trimMat);
      band.position.set(cx, Y + h * 0.78, cz);
      bGroup.add(tank, band);
    } else if (spec.archetype === 'granary_silo') {
      const rad = Math.min(w, d) * 0.46;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, h, 16), wallMat);
      body.position.set(cx, Y + h * 0.5, cz);
      body.castShadow = true;
      bGroup.add(body);
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      body.position.set(cx, Y + h * 0.5, cz);
      body.castShadow = true;
      bGroup.add(body);
    }

    // Distinct Architectural Roof Silhouettes
    if (spec.roofType === 'gabled' || spec.roofType === 'barn_gambrel') {
      const peakH = spec.roofType === 'barn_gambrel' ? 4.4 : 3.4;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.68, peakH, 4), trimMat);
      roof.rotation.y = Math.PI * 0.25;
      roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
      roof.position.set(cx, Y + h + peakH * 0.5, cz);
      bGroup.add(roof);
      // Stone chimney on homesteads & cabins
      if (spec.archetype === 'farmhouse' || spec.archetype === 'ranger_cabin' || spec.archetype === 'frontier_inn') {
        const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.1, peakH + 1.4, 1.1), warmStoneMat);
        chimney.position.set(cx + w * 0.26, Y + h + (peakH + 1.4) * 0.5 - 0.5, cz - d * 0.2);
        bGroup.add(chimney);
      }
    } else if (spec.roofType === 'hipped') {
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.64, 2.6, 4), trimMat);
      roof.rotation.y = Math.PI * 0.25;
      roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
      roof.position.set(cx, Y + h + 1.3, cz);
      bGroup.add(roof);
    } else if (spec.roofType === 'tower_spire') {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(Math.min(w, d) * 0.52, 4.2, 8), trimMat);
      spire.position.set(cx, Y + h + 2.1, cz);
      bGroup.add(spire);
      if (spec.archetype === 'lookout_tower') {
        const obsDeck = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 2.4, d * 0.72), glassMat);
        obsDeck.position.set(cx, Y + h - 1.2, cz);
        bGroup.add(obsDeck);
      }
    } else if (spec.roofType === 'flat_porch') {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 1.4, d + 0.6), trimMat);
      parapet.position.set(cx, Y + h + 0.7, cz);
      bGroup.add(parapet);
    }

    rootGroup.add(bGroup);
  };

  for (const b of ALL_EASTERN_FRONTIER_BUILDINGS) {
    buildFrontierStructure(b);
  }

  // 5. Frontier Functional Landmarks: Waterwheel, Sawmill Animated Blade & Logs, Fuel Canopy, Wilderness Campfire & Shelters
  const waterwheelGroup = new THREE.Group();
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.28, 8, 16), darkTimberMat);
  waterwheelGroup.add(wheelRim);
  for (let p = 0; p < 8; p++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 0.75), boardwalkMat);
    spoke.rotation.z = (p * Math.PI) / 4;
    waterwheelGroup.add(spoke);
  }
  waterwheelGroup.position.set(455, Y + 1.8, 3435);
  rootGroup.add(waterwheelGroup);

  // Sawmill Circular Blade, Moving Timber Carriage & Stacked Pine Logs (District 8)
  const sawBlade = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.14, 18), sawSteelMat);
  sawBlade.rotation.z = Math.PI * 0.5;
  sawBlade.position.set(590, Y + 1.8, 3592);
  const sawCarriage = new THREE.Group();
  const carriageBed = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.5, 9.5), ironMat);
  const carriageLog = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 8.2, 8), darkTimberMat);
  carriageLog.rotation.x = Math.PI * 0.5;
  carriageLog.position.y = 0.75;
  sawCarriage.add(carriageBed, carriageLog);
  sawCarriage.position.set(590, Y + 0.6, 3592);
  rootGroup.add(sawBlade, sawCarriage);

  // Roadside Fuel Canopy & Pump Islands outside Service Station (432, Y, 3721)
  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.55, 16.5), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 }));
  canopyRoof.position.set(432, Y + 4.4, 3721);
  rootGroup.add(canopyRoof);
  for (const cz of [3715, 3727]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 4.4, 8), whiteTrimMat);
    pillar.position.set(432, Y + 2.2, cz);
    const pump = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.8), ironMat);
    pump.position.set(432, Y + 0.9, cz + 1.6);
    rootGroup.add(pillar, pump);
  }

  // Wilderness Campfire Stone Ring & Warm Fire Glow (District 12: 572, Y, 3772)
  const fireStoneRing = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.24, 6, 12), warmStoneMat);
  fireStoneRing.rotation.x = Math.PI * 0.5;
  fireStoneRing.position.set(572, Y + 0.16, 3772);
  const campfireFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.65, 1.35, 7),
    new THREE.MeshBasicMaterial({ color: 0xf97316 })
  );
  campfireFlame.position.set(572, Y + 0.68, 3772);
  rootGroup.add(fireStoneRing, campfireFlame);

  // 4 Route 1701 Eastern Frontier Shuttle Bus Shelters
  for (const stop of EASTERN_FRONTIER_BUS_STOPS) {
    const shelter = new THREE.Group();
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 0.8), boardwalkMat);
    bench.position.set(0, 0.35, 0);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 2.0), darkTimberMat);
    roof.position.set(0, 2.65, 0);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.65, 6), ironMat);
    pole.position.set(1.4, 1.32, 0);
    shelter.add(bench, roof, pole);
    shelter.position.set(stop.pos.x, Y, stop.pos.z);
    rootGroup.add(shelter);
  }

  // 6. Instanced Multi-Species Vegetation (Oaks, Conifer Pines, Birches), Shrubs & Granite Boulders
  const oakSpecs: Array<{ x: number; z: number; scale: number }> = [];
  const pineSpecs: Array<{ x: number; z: number; scale: number }> = [];
  const birchSpecs: Array<{ x: number; z: number; scale: number }> = [];
  const boulderSpecs: Array<{ x: number; y: number; z: number; scale: number }> = [];

  for (let gx = 182; gx <= 658; gx += 22) {
    for (let gz = 3372; gz <= 3828; gz += 22) {
      const jx = gx + (frontierHash(gx, gz, 11) - 0.5) * 14;
      const jz = gz + (frontierHash(gx, gz, 23) - 0.5) * 14;
      if (!isClearForFrontierProps(jx, jz)) continue;
      // Keep North Pasture meadow open for grazing sightlines
      if (jx < 285 && jz < 3505 && frontierHash(gx, gz, 37) < 0.72) continue;

      const roll = frontierHash(gx, gz, 41);
      const scale = 0.8 + frontierHash(gx, gz, 53) * 0.65;
      if (jx > 545 && jz < 3520) {
        if (roll < 0.55) boulderSpecs.push({ x: jx, y: Y + 0.3, z: jz, scale: scale * 1.35 });
        else if (roll < 0.85) pineSpecs.push({ x: jx, z: jz, scale });
      } else if (roll < 0.32) {
        oakSpecs.push({ x: jx, z: jz, scale });
      } else if (roll < 0.64) {
        pineSpecs.push({ x: jx, z: jz, scale });
      } else if (roll < 0.86) {
        birchSpecs.push({ x: jx, z: jz, scale });
      } else {
        boulderSpecs.push({ x: jx, y: Y + 0.2, z: jz, scale: scale * 0.9 });
      }
    }
  }

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
  const birchBarkMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78 });
  const oakLeafMat = new THREE.MeshStandardMaterial({ color: 0x2f6e2e, roughness: 0.85 });
  const pineLeafMat = new THREE.MeshStandardMaterial({ color: 0x165b33, roughness: 0.86 });
  const birchLeafMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.82 });

  const treeDummy = new THREE.Object3D();

  const oakTrunkGeo = new THREE.CylinderGeometry(0.32, 0.48, 3.2, 6);
  oakTrunkGeo.translate(0, 1.6, 0);
  const oakCanopyGeo = new THREE.DodecahedronGeometry(2.3, 1);
  oakCanopyGeo.translate(0, 4.4, 0);
  if (oakSpecs.length > 0) {
    const trInst = new THREE.InstancedMesh(oakTrunkGeo, trunkMat, oakSpecs.length);
    const lfInst = new THREE.InstancedMesh(oakCanopyGeo, oakLeafMat, oakSpecs.length);
    oakSpecs.forEach((s, idx) => {
      treeDummy.position.set(s.x, Y, s.z);
      treeDummy.scale.setScalar(s.scale);
      treeDummy.rotation.y = (idx * 1.4) % (Math.PI * 2);
      treeDummy.updateMatrix();
      trInst.setMatrixAt(idx, treeDummy.matrix);
      lfInst.setMatrixAt(idx, treeDummy.matrix);
    });
    trInst.instanceMatrix.needsUpdate = true;
    lfInst.instanceMatrix.needsUpdate = true;
    trInst.computeBoundingSphere();
    lfInst.computeBoundingSphere();
    rootGroup.add(trInst, lfInst);
  }

  const pineTrunkGeo = new THREE.CylinderGeometry(0.24, 0.4, 3.4, 6);
  pineTrunkGeo.translate(0, 1.7, 0);
  const pineConeGeo = new THREE.ConeGeometry(2.1, 6.2, 6);
  pineConeGeo.translate(0, 5.4, 0);
  if (pineSpecs.length > 0) {
    const trInst = new THREE.InstancedMesh(pineTrunkGeo, trunkMat, pineSpecs.length);
    const lfInst = new THREE.InstancedMesh(pineConeGeo, pineLeafMat, pineSpecs.length);
    pineSpecs.forEach((s, idx) => {
      treeDummy.position.set(s.x, Y, s.z);
      treeDummy.scale.setScalar(s.scale);
      treeDummy.rotation.y = (idx * 2.1) % (Math.PI * 2);
      treeDummy.updateMatrix();
      trInst.setMatrixAt(idx, treeDummy.matrix);
      lfInst.setMatrixAt(idx, treeDummy.matrix);
    });
    trInst.instanceMatrix.needsUpdate = true;
    lfInst.instanceMatrix.needsUpdate = true;
    trInst.computeBoundingSphere();
    lfInst.computeBoundingSphere();
    rootGroup.add(trInst, lfInst);
  }

  const birchTrunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 3.8, 6);
  birchTrunkGeo.translate(0, 1.9, 0);
  const birchCrownGeo = new THREE.IcosahedronGeometry(1.75, 0);
  birchCrownGeo.translate(0, 4.6, 0);
  if (birchSpecs.length > 0) {
    const trInst = new THREE.InstancedMesh(birchTrunkGeo, birchBarkMat, birchSpecs.length);
    const lfInst = new THREE.InstancedMesh(birchCrownGeo, birchLeafMat, birchSpecs.length);
    birchSpecs.forEach((s, idx) => {
      treeDummy.position.set(s.x, Y, s.z);
      treeDummy.scale.setScalar(s.scale);
      treeDummy.rotation.y = (idx * 1.9) % (Math.PI * 2);
      treeDummy.updateMatrix();
      trInst.setMatrixAt(idx, treeDummy.matrix);
      lfInst.setMatrixAt(idx, treeDummy.matrix);
    });
    trInst.instanceMatrix.needsUpdate = true;
    lfInst.instanceMatrix.needsUpdate = true;
    trInst.computeBoundingSphere();
    lfInst.computeBoundingSphere();
    rootGroup.add(trInst, lfInst);
  }

  const boulderGeo = new THREE.DodecahedronGeometry(1.35, 0);
  boulderGeo.scale(1.3, 0.72, 1.0);
  if (boulderSpecs.length > 0) {
    const bInst = new THREE.InstancedMesh(boulderGeo, graniteMat, boulderSpecs.length);
    boulderSpecs.forEach((b, idx) => {
      treeDummy.position.set(b.x, b.y, b.z);
      treeDummy.scale.setScalar(b.scale);
      treeDummy.rotation.set(0.12 * (idx % 3), (idx * 1.7) % (Math.PI * 2), 0);
      treeDummy.updateMatrix();
      bInst.setMatrixAt(idx, treeDummy.matrix);
    });
    bInst.instanceMatrix.needsUpdate = true;
    bInst.computeBoundingSphere();
    rootGroup.add(bInst);
  }

  const update = (timeSec: number, dt: number, ops?: EasternFrontierOperationsEngine) => {
    const wheelActive = ops ? ops.isWaterwheelActive() : true;
    if (wheelActive) {
      waterwheelGroup.rotation.z -= dt * 0.75;
    }

    const sawActive = ops ? ops.isSawmillActive() : true;
    if (sawActive) {
      sawBlade.rotation.x += dt * 7.5;
      sawCarriage.position.z = 3592 + Math.sin(timeSec * 0.9) * 3.8;
    }

    campfireFlame.scale.set(
      1 + Math.sin(timeSec * 9.0) * 0.14,
      1 + Math.cos(timeSec * 11.0) * 0.18,
      1 + Math.sin(timeSec * 9.0) * 0.14
    );

    for (let i = 0; i < waterMeshes.length; i++) {
      waterMeshes[i].position.y = WATER_Y + Math.sin(timeSec * 1.6 + i) * 0.03;
    }
  };

  const dispose = () => {
    for (const t of texturesToDispose) {
      t.dispose();
    }
    const materials = new Set<THREE.Material>();
    rootGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          for (const m of obj.material) materials.add(m);
        } else if (obj.material) {
          materials.add(obj.material);
        }
      }
      if (obj instanceof THREE.InstancedMesh) {
        obj.dispose();
      }
    });
    for (const m of materials) m.dispose();
  };

  return { group: rootGroup, hingeDoorMeshes, update, dispose };
}
