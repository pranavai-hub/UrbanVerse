import * as THREE from 'three';
import {
  ALL_GREENFIELD_BUILDINGS,
  GREENFIELD_BUS_STOPS,
  GREENFIELD_CENTER,
  GREENFIELD_FARM_FIELDS,
  GREENFIELD_ROAD_CORRIDORS,
  GREENFIELD_WATER_ZONES,
  GreenfieldBuildingSpec,
  GreenfieldFarmsOperationsEngine,
} from './greenfieldFarms';

export interface GreenfieldFarmsHandle {
  group: THREE.Group;
  hingeDoorMeshes: Map<string, { pivot: THREE.Group; openAngle: number; closedAngle: number; isOpen: boolean }>;
  update: (timeSec: number, dt: number, ops?: GreenfieldFarmsOperationsEngine) => void;
  dispose: () => void;
}

function isClearForGreenfieldFoliage(x: number, z: number): boolean {
  for (const rx of GREENFIELD_ROAD_CORRIDORS.nsXs) {
    if (Math.abs(x - rx) < GREENFIELD_ROAD_CORRIDORS.halfWidth + 4.2) return false;
  }
  for (const rz of GREENFIELD_ROAD_CORRIDORS.ewZs) {
    if (Math.abs(z - rz) < GREENFIELD_ROAD_CORRIDORS.halfWidth + 4.2) return false;
  }
  for (const wz of GREENFIELD_WATER_ZONES) {
    if (x >= wz.minX - 4 && x <= wz.maxX + 4 && z >= wz.minZ - 4 && z <= wz.maxZ + 4) return false;
  }
  for (const f of GREENFIELD_FARM_FIELDS) {
    if (f.cropType !== 'orchard' && x >= f.minX - 2 && x <= f.maxX + 2 && z >= f.minZ - 2 && z <= f.maxZ + 2) {
      return false;
    }
  }
  for (let i = 0; i < ALL_GREENFIELD_BUILDINGS.length; i++) {
    const c = ALL_GREENFIELD_BUILDINGS[i];
    if (x >= c.minX - 4.5 && x <= c.maxX + 4.5 && z >= c.minZ - 4.5 && z <= c.maxZ + 4.5) {
      return false;
    }
  }
  return true;
}

function createRuralFacadeTexture(facadeHex: string, accentHex: string): THREE.Texture {
  if (typeof document === 'undefined') {
    const fallback = new THREE.DataTexture(new Uint8Array([220, 214, 196, 255]), 1, 1);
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
    // Horizontal timber siding bands
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let y = 0; y < 256; y += 16) {
      ctx.fillRect(0, y, 256, 2);
    }
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 224, 256, 32);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const wx = 18 + c * 60;
        const wy = 24 + r * 92;
        ctx.fillStyle = accentHex;
        ctx.fillRect(wx - 4, wy - 4, 38, 56);
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(wx, wy, 30, 48);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(wx + 14, wy, 2, 48);
        ctx.fillRect(wx, wy + 23, 30, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildGreenfieldFarms(): GreenfieldFarmsHandle {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'GreenfieldFarms_Phase25_Redevelopment';

  const Y = GREENFIELD_CENTER.y; // 7.0m
  const hingeDoorMeshes = new Map<
    string,
    { pivot: THREE.Group; openAngle: number; closedAngle: number; isOpen: boolean }
  >();
  const texturesToDispose: THREE.Texture[] = [];

  // Shared materials
  const pastureGrassMat = new THREE.MeshStandardMaterial({ color: 0x5c963d, roughness: 0.92 });
  const richLoamSoilMat = new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.94 });
  const gravelTrackMat = new THREE.MeshStandardMaterial({ color: 0x9c8b74, roughness: 0.88 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x2a3340, roughness: 0.86 });
  const yellowLineMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 });
  const timberFenceMat = new THREE.MeshStandardMaterial({ color: 0x784421, roughness: 0.85 });
  const siloMetalMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.34, metalness: 0.7 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.65 });
  const glassGreenhouseMat = new THREE.MeshStandardMaterial({
    color: 0xa7f3d0,
    roughness: 0.14,
    metalness: 0.18,
    transparent: true,
    opacity: 0.52,
  });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.16,
    metalness: 0.22,
    transparent: true,
    opacity: 0.82,
  });
  const wheatGoldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.84 });
  const cornGreenMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.84 });
  const riceShootMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.8 });
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.72 });
  const sunFlowerMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 });
  const stonePadMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.82 });

  // 1. Rural Meadow Ground & Rolling Peripheral Hills
  const basePasture = new THREE.Mesh(new THREE.BoxGeometry(540, 0.2, 540), pastureGrassMat);
  basePasture.position.set(GREENFIELD_CENTER.x, Y - 0.11, GREENFIELD_CENTER.z);
  basePasture.receiveShadow = true;
  rootGroup.add(basePasture);

  // Subtle rolling grassy meadow mounds along western equestrian pastures & edges
  const hillOffsets: Array<[number, number, number, number]> = [
    [-3818, 6818, 22, 3.2],
    [-3762, 6812, 18, 2.4],
    [-3826, 6372, 20, 2.6],
    [-3374, 6824, 19, 2.5],
  ];
  for (const [hx, hz, hr, hh] of hillOffsets) {
    const mound = new THREE.Mesh(
      new THREE.SphereGeometry(hr, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      pastureGrassMat
    );
    mound.scale.set(1.2, hh / hr, 0.9);
    mound.position.set(hx, Y - 0.15, hz);
    rootGroup.add(mound);
  }

  // 2. Rural Road Network, Dirt Tractor Tracks & Timber Canal Bridges
  for (const rx of GREENFIELD_ROAD_CORRIDORS.nsXs) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.14, 510), asphaltMat);
    road.position.set(rx, Y - 0.02, GREENFIELD_CENTER.z);
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 506), yellowLineMat);
    line.position.set(rx, Y + 0.055, GREENFIELD_CENTER.z);
    rootGroup.add(road, line);
  }
  for (const rz of GREENFIELD_ROAD_CORRIDORS.ewZs) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(510, 0.14, 13.5), asphaltMat);
    road.position.set(GREENFIELD_CENTER.x, Y - 0.02, rz);
    const line = new THREE.Mesh(new THREE.BoxGeometry(506, 0.02, 0.24), yellowLineMat);
    line.position.set(GREENFIELD_CENTER.x, Y + 0.055, rz);
    rootGroup.add(road, line);
  }

  // Gravel dirt farm tracks alongside wheat, corn & orchard plots
  const dirtTracks: Array<[number, number, number, number]> = [
    [-3782, 6436, 4.2, 128],
    [-3540, 6445, 92, 4.2],
    [-3412, 6458, 92, 4.2],
    [-3790, 6755, 86, 4.0],
  ];
  for (const [tx, tz, tw, td] of dirtTracks) {
    const track = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.08, td), gravelTrackMat);
    track.position.set(tx, Y + 0.01, tz);
    rootGroup.add(track);
  }

  // 3. Water Features (Flooded Rice Paddies, Irrigation Canal, Retention Pond + Canal Footbridge)
  for (const wz of GREENFIELD_WATER_ZONES) {
    const waterMesh = new THREE.Mesh(
      new THREE.BoxGeometry(wz.maxX - wz.minX, 0.22, wz.maxZ - wz.minZ),
      waterMat
    );
    waterMesh.position.set((wz.minX + wz.maxX) * 0.5, wz.surfaceY, (wz.minZ + wz.maxZ) * 0.5);
    rootGroup.add(waterMesh);
  }

  // Timber Irrigation Canal Bridge at (-3662, 6706)
  const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.45, 22), timberFenceMat);
  bridgeDeck.position.set(-3662, Y + 0.35, 6706);
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.0, 22), timberFenceMat);
  railL.position.set(-3666.3, Y + 1.0, 6706);
  const railR = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.0, 22), timberFenceMat);
  railR.position.set(-3657.7, Y + 1.0, 6706);
  rootGroup.add(bridgeDeck, railL, railR);

  // 4. Cultivated Agricultural Fields + Instanced Crops (Wheat, Corn, Rice Shoots, Vegetables, Flowers)
  const cropDummy = new THREE.Object3D();
  const cropTransforms: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; kind: number }> = [];

  for (const f of GREENFIELD_FARM_FIELDS) {
    const fw = f.maxX - f.minX;
    const fd = f.maxZ - f.minZ;
    const fcx = (f.minX + f.maxX) * 0.5;
    const fcz = (f.minZ + f.maxZ) * 0.5;

    if (f.cropType !== 'rice' && f.cropType !== 'pasture') {
      const soil = new THREE.Mesh(new THREE.BoxGeometry(fw, 0.08, fd), richLoamSoilMat);
      soil.position.set(fcx, Y + 0.01, fcz);
      rootGroup.add(soil);
    }

    const step = f.cropType === 'orchard' ? 14 : f.cropType === 'pasture' ? 20 : 4.6;
    for (let x = f.minX + 2.5; x <= f.maxX - 2.5; x += step) {
      for (let z = f.minZ + 2.5; z <= f.maxZ - 2.5; z += step) {
        if (f.cropType === 'wheat') {
          const h = f.stage === 'harvested' ? 0.25 : 1.15;
          cropTransforms.push({ x, y: Y + h * 0.5, z, sx: 1.6, sy: h, sz: 1.6, kind: 0 });
        } else if (f.cropType === 'corn') {
          const h = f.stage === 'mature' ? 2.1 : 1.25;
          cropTransforms.push({ x, y: Y + h * 0.5, z, sx: 0.48, sy: h, sz: 0.48, kind: 1 });
        } else if (f.cropType === 'rice') {
          cropTransforms.push({ x, y: Y + 0.35, z, sx: 0.55, sy: 0.72, sz: 0.55, kind: 2 });
        } else if (f.cropType === 'vegetables' || f.cropType === 'experimental') {
          cropTransforms.push({ x, y: Y + 0.4, z, sx: 1.1, sy: 0.65, sz: 1.1, kind: 2 });
        } else if (f.cropType === 'flowers') {
          cropTransforms.push({ x, y: Y + 0.55, z, sx: 0.7, sy: 1.0, sz: 0.7, kind: 3 });
        }
      }
    }
  }

  // Batch crop stalks via InstancedMesh by kind
  const wheatCrops = cropTransforms.filter((c) => c.kind === 0);
  const cornCrops = cropTransforms.filter((c) => c.kind === 1);
  const greenCrops = cropTransforms.filter((c) => c.kind === 2);
  const flowerCrops = cropTransforms.filter((c) => c.kind === 3);

  const buildCropInst = (items: typeof cropTransforms, geo: THREE.BufferGeometry, mat: THREE.Material) => {
    if (items.length === 0) return;
    const inst = new THREE.InstancedMesh(geo, mat, items.length);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      cropDummy.position.set(it.x, it.y, it.z);
      cropDummy.scale.set(it.sx, it.sy, it.sz);
      cropDummy.rotation.set(0, (i * 0.41) % (Math.PI * 2), 0);
      cropDummy.updateMatrix();
      inst.setMatrixAt(i, cropDummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    rootGroup.add(inst);
  };

  buildCropInst(wheatCrops, new THREE.BoxGeometry(1, 1, 1), wheatGoldMat);
  buildCropInst(cornCrops, new THREE.CylinderGeometry(0.45, 0.75, 1, 6), cornGreenMat);
  buildCropInst(greenCrops, new THREE.ConeGeometry(0.65, 1, 6), riceShootMat);
  buildCropInst(flowerCrops, new THREE.DodecahedronGeometry(0.6, 0), sunFlowerMat);
  buildCropInst(flowerCrops.filter((_, idx) => idx % 2 === 0), new THREE.DodecahedronGeometry(0.45, 0), flowerMat);

  // 5. Split-Rail Timber Pasture Fences around Livestock Meadows
  const buildFenceRect = (minX: number, maxX: number, minZ: number, maxZ: number) => {
    const fGroup = new THREE.Group();
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    for (const rz of [minZ, maxZ]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, 0.14), timberFenceMat);
      rail.position.set(cx, Y + 0.95, rz);
      fGroup.add(rail);
    }
    for (const rx of [minX, maxX]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, d), timberFenceMat);
      rail.position.set(rx, Y + 0.95, cz);
      fGroup.add(rail);
    }
    rootGroup.add(fGroup);
  };
  buildFenceRect(-3464, -3360, 6612, 6676);
  buildFenceRect(-3842, -3738, 6760, 6840);

  // 6. 38 Rural & Agricultural Buildings (15 Enterable w/ Interiors + 23 Support Structures)
  const buildRuralStructure = (spec: GreenfieldBuildingSpec) => {
    const bGroup = new THREE.Group();
    const w = spec.maxX - spec.minX;
    const d = spec.maxZ - spec.minZ;
    const h = spec.height;
    const cx = (spec.minX + spec.maxX) * 0.5;
    const cz = (spec.minZ + spec.maxZ) * 0.5;

    const tex = createRuralFacadeTexture(spec.facadeHex, spec.accentHex);
    tex.repeat.set(Math.max(1, Math.round(w / 10)), Math.max(1, Math.round(h / 6)));
    texturesToDispose.push(tex);
    const wallMat =
      spec.archetype === 'greenhouse'
        ? glassGreenhouseMat
        : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
    const trimMat = new THREE.MeshStandardMaterial({ color: spec.accentHex, roughness: 0.65 });

    const foundation = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.3, d + 0.7), stonePadMat);
    foundation.position.set(cx, Y + 0.15, cz);
    bGroup.add(foundation);

    if (spec.enterable && spec.walkInDoor) {
      const side = spec.walkInDoor.side;
      const wallT = 0.45;
      const doorW = 3.8;
      const doorH = 3.4;

      const floor = new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, 0.12, d - 0.5), timberFenceMat);
      floor.position.set(cx, Y + 0.08, cz);
      const roofPlate = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.5, d + 0.6), trimMat);
      roofPlate.position.set(cx, Y + h, cz);
      bGroup.add(floor, roofPlate);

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
          const transom = new THREE.Mesh(new THREE.BoxGeometry(doorW, Math.max(1, h - doorH), wallT), wallMat);
          transom.position.set(wx, Y + doorH + (h - doorH) * 0.5, wz);
          bGroup.add(transom);
        } else {
          addWall(wx, wz - (doorW * 0.5 + seg * 0.5), wallT, seg);
          addWall(wx, wz + (doorW * 0.5 + seg * 0.5), wallT, seg);
          const transom = new THREE.Mesh(new THREE.BoxGeometry(wallT, Math.max(1, h - doorH), doorW), wallMat);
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

      const pivot = new THREE.Group();
      const dx = spec.walkInDoor.x;
      const dz = spec.walkInDoor.z;
      const isNS = side === 'north' || side === 'south';
      pivot.position.set(isNS ? dx - 1.5 : dx, Y, isNS ? dz : dz - 1.5);
      const leaf = new THREE.Mesh(
        new THREE.BoxGeometry(isNS ? 2.8 : 0.14, 3.1, isNS ? 0.14 : 2.8),
        trimMat
      );
      leaf.position.set(isNS ? 1.4 : 0, 1.55, isNS ? 0 : 1.4);
      pivot.add(leaf);
      bGroup.add(pivot);
      hingeDoorMeshes.set(`door_${spec.id}`, {
        pivot,
        closedAngle: 0,
        openAngle: Math.PI * 0.48,
        isOpen: false,
      });

      if ((spec.floors ?? 1) >= 2) {
        const mez = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 0.2, d * 0.72), timberFenceMat);
        mez.position.set(cx, Y + 4.15, cz);
        bGroup.add(mez);
      }

      // Interior details
      const table = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.9, 1.6), timberFenceMat);
      table.position.set(cx, Y + 0.55, cz);
      bGroup.add(table);

      if (spec.archetype === 'barn' || spec.archetype === 'stables') {
        for (let b = -1; b <= 1; b += 2) {
          const hay = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.4, 2.4), wheatGoldMat);
          hay.position.set(cx + b * 6.5, Y + 0.8, cz - 3.0);
          bGroup.add(hay);
        }
      } else if (spec.archetype === 'greenhouse') {
        for (let r = -1; r <= 1; r++) {
          const planter = new THREE.Mesh(new THREE.BoxGeometry(w * 0.65, 0.95, 2.2), cornGreenMat);
          planter.position.set(cx, Y + 0.55, cz + r * 5.2);
          bGroup.add(planter);
        }
      }
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      body.position.set(cx, Y + h * 0.5, cz);
      body.castShadow = true;
      bGroup.add(body);
    }

    if (spec.roofType === 'gabled') {
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.min(w, d) * 0.58, 4.4, 4), trimMat);
      roof.rotation.y = Math.PI * 0.25;
      roof.position.set(cx, Y + h + 2.2, cz);
      bGroup.add(roof);
    } else if (spec.roofType === 'dome_glass') {
      const glassRoof = new THREE.Mesh(
        new THREE.CylinderGeometry(Math.min(w, d) * 0.48, Math.min(w, d) * 0.48, Math.max(w, d), 12, 1, false, 0, Math.PI),
        glassGreenhouseMat
      );
      glassRoof.rotation.z = Math.PI * 0.5;
      if (d > w) glassRoof.rotation.y = Math.PI * 0.5;
      glassRoof.position.set(cx, Y + h, cz);
      bGroup.add(glassRoof);
    } else if (spec.roofType === 'silo_cylinder') {
      for (const ox of [-13, 0, 13]) {
        const silo = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 4.8, 22, 14), siloMetalMat);
        silo.position.set(cx + ox, Y + 11, spec.minZ - 6);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(4.8, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), siloMetalMat);
        cap.position.set(cx + ox, Y + 22, spec.minZ - 6);
        bGroup.add(silo, cap);
      }
    }

    rootGroup.add(bGroup);
  };

  for (const b of ALL_GREENFIELD_BUILDINGS) {
    buildRuralStructure(b);
  }

  // 7. Animated Farm Machinery (Tractor, Combine Harvester, Irrigation Sprayer) & Livestock Paddocks
  const createTractorModel = (bodyHex: number): THREE.Group => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.4, 3.8),
      new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.45 })
    );
    body.position.y = 1.25;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.3, 1.8), glassGreenhouseMat);
    cab.position.set(0, 2.35, -0.5);
    const wheelGeoRear = new THREE.CylinderGeometry(0.95, 0.95, 0.55, 12);
    wheelGeoRear.rotateZ(Math.PI * 0.5);
    const wheelGeoFront = new THREE.CylinderGeometry(0.58, 0.58, 0.42, 10);
    wheelGeoFront.rotateZ(Math.PI * 0.5);
    for (const sx of [-1.15, 1.15]) {
      const rw = new THREE.Mesh(wheelGeoRear, darkIronMat);
      rw.position.set(sx, 0.95, -1.1);
      const fw = new THREE.Mesh(wheelGeoFront, darkIronMat);
      fw.position.set(sx, 0.58, 1.25);
      g.add(rw, fw);
    }
    g.add(body, cab);
    return g;
  };

  const tractorA = createTractorModel(0x16a34a);
  tractorA.position.set(-3782, Y, 6432);
  rootGroup.add(tractorA);

  const combineHarvester = createTractorModel(0xdc2626);
  combineHarvester.scale.set(1.35, 1.35, 1.45);
  const headerBar = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 5.2, 10), wheatGoldMat);
  headerBar.rotation.z = Math.PI * 0.5;
  headerBar.position.set(0, 0.85, 2.4);
  combineHarvester.add(headerBar);
  combineHarvester.position.set(-3540, Y, 6432);
  rootGroup.add(combineHarvester);

  // Livestock Animals (cattle, sheep, goats, horses, pigs, chickens, ducks) inside pastures & pond
  const livestockList: Array<{ mesh: THREE.Group; baseX: number; baseZ: number; phase: number; radius: number }> = [];
  const createQuadruped = (colorHex: number, scale: number): THREE.Group => {
    const ag = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.82 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.75 * scale, 0.65 * scale, 1.4 * scale), mat);
    torso.position.y = 0.72 * scale;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.45 * scale, 0.45 * scale, 0.52 * scale), mat);
    head.position.set(0, 0.95 * scale, 0.78 * scale);
    for (const lx of [-0.24 * scale, 0.24 * scale]) {
      for (const lz of [-0.46 * scale, 0.46 * scale]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16 * scale, 0.52 * scale, 0.16 * scale), mat);
        leg.position.set(lx, 0.26 * scale, lz);
        ag.add(leg);
      }
    }
    ag.add(torso, head);
    return ag;
  };

  // Dairy cattle + sheep + goats + pigs in East Pasture (-3412, 6644)
  const dairyMix: Array<[number, number, number, number, number]> = [
    [-3434, 6634, 0xf8fafc, 1.15, 0],
    [-3420, 6648, 0x78350f, 1.12, 1],
    [-3396, 6632, 0xf1f5f9, 0.72, 2],
    [-3384, 6650, 0xe7e5e4, 0.68, 3],
    [-3442, 6658, 0xfda4af, 0.65, 4],
  ];
  for (const [lx, lz, col, sc, ph] of dairyMix) {
    const ani = createQuadruped(col, sc);
    ani.position.set(lx, Y, lz);
    rootGroup.add(ani);
    livestockList.push({ mesh: ani, baseX: lx, baseZ: lz, phase: ph * 1.4, radius: 4.5 });
  }
  // Equestrian Horses in SW Pasture (-3790, 6798)
  for (let h = 0; h < 4; h++) {
    const hx = -3820 + h * 18;
    const hz = 6798;
    const horse = createQuadruped(h % 2 === 0 ? 0x78350f : 0x1e293b, 1.25);
    horse.position.set(hx, Y, hz);
    rootGroup.add(horse);
    livestockList.push({ mesh: horse, baseX: hx, baseZ: hz, phase: h * 1.9, radius: 6.0 });
  }
  // Ducks & Chickens near Retention Pond (-3662, 6762)
  for (let d = 0; d < 6; d++) {
    const dx = -3686 + d * 10;
    const dz = d < 3 ? 6764 : 6816;
    const bird = createQuadruped(d < 3 ? 0xf8fafc : 0xd97706, 0.38);
    bird.position.set(dx, Y, dz);
    rootGroup.add(bird);
    livestockList.push({ mesh: bird, baseX: dx, baseZ: dz, phase: d * 1.1, radius: 3.2 });
  }

  // 8. Route 1501 Bus Stop Shelters
  for (const stop of GREENFIELD_BUS_STOPS) {
    const shelter = new THREE.Group();
    const pad = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 2.8), stonePadMat);
    pad.position.set(stop.pos.x, Y + 0.08, stop.pos.z);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.16, 2.4), timberFenceMat);
    roof.position.set(stop.pos.x, Y + 2.9, stop.pos.z);
    shelter.add(pad, roof);
    rootGroup.add(shelter);
  }

  // 9. Instanced Trees (Orchard Mango/Citrus Trees + Hedgerows + Broadleaf & Conifer Windbreaks)
  const treeList: Array<{ x: number; z: number; isOrchard: boolean; idx: number }> = [];
  // Mango orchard rows
  for (let x = -3456; x <= -3366; x += 15) {
    for (let z = 6368; z <= 6452; z += 15) {
      treeList.push({ x, z, isOrchard: true, idx: treeList.length });
    }
  }
  // Hedgerows & windbreak trees
  for (let gx = -3842; gx <= -3358; gx += 18) {
    for (let gz = 6358; gz <= 6842; gz += 18) {
      if (isClearForGreenfieldFoliage(gx, gz)) {
        treeList.push({ x: gx, z: gz, isOrchard: false, idx: treeList.length });
      }
    }
  }

  if (treeList.length > 0) {
    const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.44, 3.8, 7), timberFenceMat, treeList.length);
    const canopyInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(2.3, 1),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.84 }),
      treeList.length
    );
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < treeList.length; i++) {
      const tp = treeList[i];
      const sc = tp.isOrchard ? 0.92 : 1.0 + (i % 4) * 0.16;
      dummy.position.set(tp.x, Y + 1.9 * sc, tp.z);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tp.x, Y + 4.2 * sc, tp.z);
      dummy.scale.set(sc * 1.15, sc * 0.95, sc * 1.15);
      dummy.updateMatrix();
      canopyInst.setMatrixAt(i, dummy.matrix);
      col.setHex(tp.isOrchard ? (i % 2 === 0 ? 0x15803d : 0x65a30d) : i % 3 === 0 ? 0x166534 : 0x22c55e);
      canopyInst.setColorAt(i, col);
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceMatrix.needsUpdate = true;
    if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
    rootGroup.add(trunkInst, canopyInst);
  }

  let animTractor = 0;
  let animCombine = 0;

  return {
    group: rootGroup,
    hingeDoorMeshes,
    update: (timeSec: number, dt: number, ops?: GreenfieldFarmsOperationsEngine) => {
      const stepDt = Math.min(Math.max(dt, 0.001), 0.1);
      if (!ops || ops.isTractorActive()) {
        animTractor += stepDt * 0.35;
        tractorA.position.z = 6402 + Math.sin(animTractor) * 28;
        tractorA.rotation.y = Math.cos(animTractor) >= 0 ? 0 : Math.PI;
      }
      if (!ops || ops.isCombineActive()) {
        animCombine += stepDt * 0.25;
        combineHarvester.position.x = -3540 + Math.sin(animCombine) * 34;
        combineHarvester.rotation.y = Math.cos(animCombine) >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        headerBar.rotation.x = timeSec * 4.0;
      }
      for (let i = 0; i < livestockList.length; i++) {
        const l = livestockList[i];
        const a = timeSec * 0.45 + l.phase;
        l.mesh.position.x = l.baseX + Math.sin(a) * l.radius;
        l.mesh.position.z = l.baseZ + Math.cos(a * 0.8) * l.radius;
        l.mesh.rotation.y = Math.atan2(Math.cos(a) * 0.45, -Math.sin(a * 0.8) * 0.8 * 0.45);
      }
    },
    dispose: () => {
      for (const tex of texturesToDispose) tex.dispose();
      rootGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) {
            for (const mat of m.material) mat.dispose();
          } else if (m.material) {
            m.material.dispose();
          }
        }
      });
    },
  };
}
