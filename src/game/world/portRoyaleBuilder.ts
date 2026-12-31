import * as THREE from 'three';
import {
  ALL_PORT_ROYALE_BUILDINGS,
  PORT_ROYALE_BUS_STOPS,
  PORT_ROYALE_CENTER,
  PORT_ROYALE_ROAD_CORRIDORS,
  PORT_ROYALE_WATER_ZONES,
  PortRoyaleBuildingSpec,
  PortRoyaleHarborOperationsEngine,
} from './portRoyaleHarbor';

export interface PortRoyaleHarborHandle {
  group: THREE.Group;
  hingeDoorMeshes: Map<string, { pivot: THREE.Group; openAngle: number; closedAngle: number; isOpen: boolean }>;
  update: (timeSec: number, dt: number, ops?: PortRoyaleHarborOperationsEngine) => void;
  dispose: () => void;
}

function createSeaportFacadeTexture(facadeHex: string, accentHex: string): THREE.Texture {
  if (typeof document === 'undefined') {
    const fallback = new THREE.DataTexture(new Uint8Array([212, 222, 232, 255]), 1, 1);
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
    // Corrugated steel cladding ribs
    ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
    for (let x = 0; x < 256; x += 12) {
      ctx.fillRect(x, 0, 3, 256);
    }
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 256, 14);
    ctx.fillRect(0, 226, 256, 30);
    for (let c = 0; c < 4; c++) {
      const wx = 18 + c * 60;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(wx - 2, 34, 38, 48);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(wx, 36, 34, 44);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function isClearForPortLandscaping(x: number, z: number): boolean {
  if (z > 7522) return false;
  for (const rx of PORT_ROYALE_ROAD_CORRIDORS.nsXs) {
    if (Math.abs(x - rx) < PORT_ROYALE_ROAD_CORRIDORS.halfWidth + 4.5) return false;
  }
  for (const rz of PORT_ROYALE_ROAD_CORRIDORS.ewZs) {
    if (Math.abs(z - rz) < PORT_ROYALE_ROAD_CORRIDORS.halfWidth + 4.5) return false;
  }
  // Keep container stacking yard clear
  if (x >= -342 && x <= -234 && z >= 7388 && z <= 7464) return false;
  // Keep rail spur clear
  if (x >= -124 && x <= -96 && z <= 7385) return false;
  for (let i = 0; i < ALL_PORT_ROYALE_BUILDINGS.length; i++) {
    const c = ALL_PORT_ROYALE_BUILDINGS[i];
    if (x >= c.minX - 4.5 && x <= c.maxX + 4.5 && z >= c.minZ - 4.5 && z <= c.maxZ + 4.5) {
      return false;
    }
  }
  return true;
}

export function buildPortRoyaleHarbor(): PortRoyaleHarborHandle {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'PortRoyaleHarbor_Phase26_Redevelopment';

  const Y = PORT_ROYALE_CENTER.y; // 2.5m
  const WATER_Y = PORT_ROYALE_CENTER.waterSurfaceY; // 1.55m
  const hingeDoorMeshes = new Map<
    string,
    { pivot: THREE.Group; openAngle: number; closedAngle: number; isOpen: boolean }
  >();
  const texturesToDispose: THREE.Texture[] = [];

  // Shared materials
  const concreteApronMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
  const quayDeckMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.86 });
  const yellowLineMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 });
  const whiteLineMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const rockJettyMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92 });
  const craneRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.36, metalness: 0.55 });
  const craneYellowMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.38, metalness: 0.45 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.42, metalness: 0.7 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.65 });
  const harborWaterMat = new THREE.MeshStandardMaterial({
    color: 0x0369a1,
    roughness: 0.14,
    metalness: 0.28,
    transparent: true,
    opacity: 0.86,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    roughness: 0.14,
    metalness: 0.25,
    transparent: true,
    opacity: 0.56,
  });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82 });

  // 1. Landside Concrete Port Terminal Pad (z <= 7535) & Harbor Deep-Water Basin (z > 7535)
  const portLandApron = new THREE.Mesh(new THREE.BoxGeometry(530, 0.24, 380), concreteApronMat);
  portLandApron.position.set(PORT_ROYALE_CENTER.x, Y - 0.12, 7345);
  portLandApron.receiveShadow = true;
  rootGroup.add(portLandApron);

  // Heavy Concrete Quay Wall at z = 7535
  const quayWall = new THREE.Mesh(new THREE.BoxGeometry(530, 3.0, 4.0), quayDeckMat);
  quayWall.position.set(PORT_ROYALE_CENTER.x, Y - 1.1, 7535);
  rootGroup.add(quayWall);

  // Harbor Ocean Basin Water Mesh
  const wz = PORT_ROYALE_WATER_ZONES[0];
  const harborWaterMesh = new THREE.Mesh(
    new THREE.BoxGeometry(wz.maxX - wz.minX, 0.4, wz.maxZ - wz.minZ),
    harborWaterMat
  );
  harborWaterMesh.position.set((wz.minX + wz.maxX) * 0.5, WATER_Y, (wz.minZ + wz.maxZ) * 0.5);
  rootGroup.add(harborWaterMesh);

  // Southern Stone Breakwater Barrier protecting harbor channel (z = 7746)
  const breakwaterWest = new THREE.Mesh(new THREE.BoxGeometry(250, 3.8, 12), rockJettyMat);
  breakwaterWest.position.set(-245, WATER_Y + 0.6, 7746);
  const breakwaterEast = new THREE.Mesh(new THREE.BoxGeometry(190, 3.8, 12), rockJettyMat);
  breakwaterEast.position.set(75, WATER_Y + 0.6, 7746);
  rootGroup.add(breakwaterWest, breakwaterEast);

  // 2. Three Deep-Water Concrete Piers + Mooring Bollards + Rubber Fenders
  const pierSpecs: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [
    { minX: -288, maxX: -226, minZ: 7535, maxZ: 7688 }, // Container Pier
    { minX: -136, maxX: -76, minZ: 7535, maxZ: 7676 },  // General Cargo Quay Pier
    { minX: 26, maxX: 84, minZ: 7535, maxZ: 7666 },     // Passenger Ferry Pier
  ];
  for (const p of pierSpecs) {
    const pw = p.maxX - p.minX;
    const pd = p.maxZ - p.minZ;
    const pcx = (p.minX + p.maxX) * 0.5;
    const pcz = (p.minZ + p.maxZ) * 0.5;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(pw, 2.2, pd), quayDeckMat);
    deck.position.set(pcx, Y - 1.0, pcz);
    deck.receiveShadow = true;
    rootGroup.add(deck);

    // Yellow safety curbing & mooring bollards along pier sides
    for (let bz = p.minZ + 12; bz <= p.maxZ - 8; bz += 22) {
      for (const bx of [p.minX + 1.8, p.maxX - 1.8]) {
        const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.85, 8), craneYellowMat);
        bollard.position.set(bx, Y + 0.45, bz);
        const fender = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.0, 2.2), darkIronMat);
        fender.position.set(bx < pcx ? p.minX - 0.2 : p.maxX + 0.2, WATER_Y + 0.4, bz);
        rootGroup.add(bollard, fender);
      }
    }
  }

  // 3. Heavy-Cargo Truck Boulevards, Turning Aprons & Intermodal Freight Rail Spur
  for (const rx of PORT_ROYALE_ROAD_CORRIDORS.nsXs) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(15, 0.14, 370), asphaltMat);
    road.position.set(rx, Y + 0.02, 7350);
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 366), yellowLineMat);
    line.position.set(rx, Y + 0.095, 7350);
    rootGroup.add(road, line);
  }
  for (const rz of PORT_ROYALE_ROAD_CORRIDORS.ewZs) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(510, 0.14, 15), asphaltMat);
    road.position.set(PORT_ROYALE_CENTER.x, Y + 0.02, rz);
    const line = new THREE.Mesh(new THREE.BoxGeometry(506, 0.02, 0.28), yellowLineMat);
    line.position.set(PORT_ROYALE_CENTER.x, Y + 0.095, rz);
    rootGroup.add(road, line);
  }

  // Freight Rail Spur aligned alongside North-South Mainline (x = -112 & -118, z = 7160..7345)
  for (const railX of [-114, -112.4, -120, -118.4]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 185), steelMat);
    rail.position.set(railX, Y + 0.12, 7252);
    rootGroup.add(rail);
  }
  // Parked Freight Locomotive & Container Flatcars on siding (-113.2, 7240..7295)
  const loco = new THREE.Group();
  const locoBody = new THREE.Mesh(new THREE.BoxGeometry(3.1, 3.6, 13.5), craneYellowMat);
  locoBody.position.y = 2.0;
  const locoCab = new THREE.Mesh(new THREE.BoxGeometry(3.15, 1.4, 3.8), darkIronMat);
  locoCab.position.set(0, 3.2, -3.5);
  loco.add(locoBody, locoCab);
  loco.position.set(-113.2, Y + 0.2, 7290);
  rootGroup.add(loco);

  for (let fc = 0; fc < 3; fc++) {
    const flatcar = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.7, 13.5), darkIronMat);
    flatcar.position.set(-113.2, Y + 0.65, 7272 - fc * 15);
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 2.6, 11.8),
      fc % 2 === 0 ? craneRedMat : new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 })
    );
    box.position.set(-113.2, Y + 2.3, 7272 - fc * 15);
    rootGroup.add(flatcar, box);
  }

  // 4. Instanced Color-Varied Shipping Container Yard Stacks (District 5 & Container Pier)
  const containerSpecs: Array<{ x: number; y: number; z: number; rotY: number; color: number }> = [];
  const teupalette = [0xdc2626, 0x0284c7, 0x16a34a, 0xf59e0b, 0x1d4ed8, 0xea580c];
  let idxC = 0;
  for (let x = -332; x <= -248; x += 14) {
    for (let z = 7398; z <= 7454; z += 9) {
      const tiers = 1 + ((Math.abs(x + z) / 3) % 3) | 0;
      for (let t = 0; t < tiers; t++) {
        containerSpecs.push({
          x,
          y: Y + 1.3 + t * 2.62,
          z,
          rotY: 0,
          color: teupalette[idxC % teupalette.length],
        });
        idxC++;
      }
    }
  }
  // Additional container stacks along West Container Pier
  for (let z = 7556; z <= 7646; z += 18) {
    for (let t = 0; t < 2; t++) {
      containerSpecs.push({
        x: -268,
        y: Y + 1.3 + t * 2.62,
        z,
        rotY: Math.PI * 0.5,
        color: teupalette[(idxC + t) % teupalette.length],
      });
    }
    idxC++;
  }

  if (containerSpecs.length > 0) {
    const teuGeo = new THREE.BoxGeometry(11.8, 2.58, 2.45);
    const teuMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.52, metalness: 0.25 });
    const teuInst = new THREE.InstancedMesh(teuGeo, teuMat, containerSpecs.length);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < containerSpecs.length; i++) {
      const c = containerSpecs[i];
      dummy.position.set(c.x, c.y, c.z);
      dummy.rotation.set(0, c.rotY, 0);
      dummy.updateMatrix();
      teuInst.setMatrixAt(i, dummy.matrix);
      col.setHex(c.color);
      teuInst.setColorAt(i, col);
    }
    teuInst.instanceMatrix.needsUpdate = true;
    if (teuInst.instanceColor) teuInst.instanceColor.needsUpdate = true;
    rootGroup.add(teuInst);
  }

  // 5. 38 Maritime & Industrial Port Buildings (15 Enterable w/ Interiors + 23 Support)
  const buildPortBuilding = (spec: PortRoyaleBuildingSpec) => {
    const bGroup = new THREE.Group();
    const w = spec.maxX - spec.minX;
    const d = spec.maxZ - spec.minZ;
    const h = spec.height;
    const cx = (spec.minX + spec.maxX) * 0.5;
    const cz = (spec.minZ + spec.maxZ) * 0.5;

    const tex = createSeaportFacadeTexture(spec.facadeHex, spec.accentHex);
    tex.repeat.set(Math.max(1, Math.round(w / 10)), Math.max(1, Math.round(h / 7)));
    texturesToDispose.push(tex);
    const wallMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.68, metalness: 0.18 });
    const trimMat = new THREE.MeshStandardMaterial({ color: spec.accentHex, roughness: 0.42, metalness: 0.35 });

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.3, d + 0.7), quayDeckMat);
    plinth.position.set(cx, Y + 0.15, cz);
    bGroup.add(plinth);

    if (spec.enterable && spec.walkInDoor) {
      const side = spec.walkInDoor.side;
      const wallT = 0.45;
      const doorW = 3.8;
      const doorH = 3.4;

      const floor = new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, 0.12, d - 0.5), concreteApronMat);
      floor.position.set(cx, Y + 0.08, cz);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.55, d + 0.5), trimMat);
      roof.position.set(cx, Y + h, cz);
      bGroup.add(floor, roof);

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
        glassMat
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
        const mez = new THREE.Mesh(new THREE.BoxGeometry(w * 0.54, 0.2, d * 0.72), concreteApronMat);
        mez.position.set(cx, Y + 4.15, cz);
        bGroup.add(mez);
      }

      const desk = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.0, 1.4), trimMat);
      desk.position.set(cx, Y + 0.58, cz);
      bGroup.add(desk);
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      body.position.set(cx, Y + h * 0.5, cz);
      body.castShadow = true;
      bGroup.add(body);
    }

    if (spec.roofType === 'control_cab') {
      const cab = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * 0.34, 4.5, 10), glassMat);
      cab.position.set(cx, Y + h + 2.2, cz);
      const radarDish = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.55, 0.9), craneRedMat);
      radarDish.position.set(cx, Y + h + 5.6, cz);
      bGroup.add(cab, radarDish);
    } else if (spec.roofType === 'curved_terminal') {
      const arch = new THREE.Mesh(
        new THREE.CylinderGeometry(Math.min(w, d) * 0.46, Math.min(w, d) * 0.46, Math.max(w, d), 12, 1, false, 0, Math.PI),
        trimMat
      );
      arch.rotation.z = Math.PI * 0.5;
      if (d > w) arch.rotation.y = Math.PI * 0.5;
      arch.position.set(cx, Y + h, cz);
      bGroup.add(arch);
    } else if (spec.roofType === 'gabled') {
      const gable = new THREE.Mesh(new THREE.ConeGeometry(Math.min(w, d) * 0.55, 3.6, 4), trimMat);
      gable.rotation.y = Math.PI * 0.25;
      gable.position.set(cx, Y + h + 1.8, cz);
      bGroup.add(gable);
    }

    rootGroup.add(bGroup);
  };

  for (const b of ALL_PORT_ROYALE_BUILDINGS) {
    buildPortBuilding(b);
  }

  // Marine Fuel Storage Cylinders in District 4 (84..132, 7208..7260)
  for (const [tx, tz] of [
    [60, 7228],
    [82, 7228],
  ]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 10, 16), whiteLineMat);
    tank.position.set(tx, Y + 5, tz);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(7.3, 7.3, 1.2, 16), craneYellowMat);
    stripe.position.set(tx, Y + 7.5, tz);
    rootGroup.add(tank, stripe);
  }

  // 6. Animated Heavy Port Cranes (3 STS Container Gantries + 2 RTG Yard Cranes + Reach Stackers)
  const stsTrolleys: Array<{ trolley: THREE.Group; baseX: number; phase: number }> = [];
  for (let c = 0; c < 3; c++) {
    const cz = 7564 + c * 44;
    const cx = -238;
    const gantry = new THREE.Group();
    for (const sx of [-9, 9]) {
      for (const sz of [-6, 6]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(1.4, 34, 1.4), craneRedMat);
        leg.position.set(cx + sx, Y + 17, cz + sz);
        gantry.add(leg);
      }
    }
    const boom = new THREE.Mesh(new THREE.BoxGeometry(62, 2.2, 12), craneRedMat);
    boom.position.set(cx + 12, Y + 34.5, cz);
    const towerTop = new THREE.Mesh(new THREE.BoxGeometry(8, 12, 11), craneRedMat);
    towerTop.position.set(cx, Y + 40, cz);
    gantry.add(boom, towerTop);

    const trolley = new THREE.Group();
    const cab = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.5, 4.5), craneYellowMat);
    cab.position.set(0, Y + 32.5, cz);
    const cables = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 13, 6), steelMat);
    cables.position.set(0, Y + 25.5, cz);
    const liftedTeu = new THREE.Mesh(
      new THREE.BoxGeometry(11.6, 2.5, 2.4),
      new THREE.MeshStandardMaterial({ color: teupalette[c % teupalette.length], roughness: 0.45 })
    );
    liftedTeu.position.set(0, Y + 18.0, cz);
    trolley.add(cab, cables, liftedTeu);
    trolley.position.x = cx + 18;
    rootGroup.add(gantry, trolley);
    stsTrolleys.push({ trolley, baseX: cx + 12, phase: c * 2.1 });
  }

  // 2 RTG Container Yard Gantry Cranes (z = 7416 & z = 7440)
  const rtgCranes: Array<{ group: THREE.Group; baseX: number; phase: number }> = [];
  for (let r = 0; r < 2; r++) {
    const rGroup = new THREE.Group();
    const rz = 7416 + r * 24;
    for (const sz of [-8, 8]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(1.1, 16, 1.1), craneYellowMat);
      leg.position.set(0, Y + 8, sz);
      rGroup.add(leg);
    }
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.6, 17.5), craneYellowMat);
    crossBeam.position.set(0, Y + 16.5, 0);
    rGroup.add(crossBeam);
    rGroup.position.set(-290, 0, rz);
    rootGroup.add(rGroup);
    rtgCranes.push({ group: rGroup, baseX: -290, phase: r * 2.4 });
  }

  // Reach-stacker forklift at container yard apron
  const reachStacker = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 5.2), craneYellowMat);
  reachStacker.position.set(-252, Y + 1.3, 7488);
  rootGroup.add(reachStacker);

  // 7. Varied Marine Vessel Fleet (2 Ocean Container Ships, Bulk Cargo Ship, Animated Passenger Ferry, 2 Tugs)
  const createVessel = (len: number, width: number, hullHex: number, deckHex: number, cargoType: 'container' | 'bulk' | 'ferry' | 'tug'): THREE.Group => {
    const ship = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: hullHex, roughness: 0.55 });
    const deckMat = new THREE.MeshStandardMaterial({ color: deckHex, roughness: 0.65 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(width, 6.0, len), hullMat);
    hull.position.y = 1.6;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(width - 0.8, 0.8, len - 2), deckMat);
    deck.position.y = 4.9;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(width * 0.78, 7.5, Math.min(12, len * 0.2)), whiteLineMat);
    bridge.position.set(0, 8.6, -len * 0.34);
    ship.add(hull, deck, bridge);

    if (cargoType === 'container') {
      for (let zOff = -len * 0.14; zOff <= len * 0.32; zOff += 13.5) {
        for (let xOff = -width * 0.28; xOff <= width * 0.28; xOff += 3.2) {
          const box = new THREE.Mesh(
            new THREE.BoxGeometry(2.5, 5.0, 11.5),
            new THREE.MeshStandardMaterial({
              color: teupalette[Math.abs(Math.round(zOff + xOff)) % teupalette.length],
              roughness: 0.48,
            })
          );
          box.position.set(xOff, 7.8, zOff);
          ship.add(box);
        }
      }
    } else if (cargoType === 'bulk') {
      for (const zOff of [-14, 14]) {
        const hatch = new THREE.Mesh(new THREE.BoxGeometry(width * 0.65, 2.2, 16), craneRedMat);
        hatch.position.set(0, 6.2, zOff);
        ship.add(hatch);
      }
    } else if (cargoType === 'ferry') {
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, 4.4, len * 0.68), whiteLineMat);
      cabin.position.set(0, 6.8, 0);
      const winBand = new THREE.Mesh(new THREE.BoxGeometry(width * 0.88, 1.5, len * 0.62), glassMat);
      winBand.position.set(0, 7.2, 0);
      ship.add(cabin, winBand);
    }
    return ship;
  };

  const containerShipA = createVessel(92, 19, 0x0f172a, 0x991b1b, 'container');
  containerShipA.position.set(-206, WATER_Y, 7618);
  const containerShipB = createVessel(78, 17, 0x1e3a8a, 0xb45309, 'container');
  containerShipB.position.set(-312, WATER_Y, 7626);
  const bulkCargoShip = createVessel(68, 15, 0x7f1d1d, 0x334155, 'bulk');
  bulkCargoShip.position.set(-56, WATER_Y, 7624);
  const passengerFerry = createVessel(42, 12, 0x0284c7, 0xf8fafc, 'ferry');
  passengerFerry.position.set(104, WATER_Y, 7628);
  const tugBoatA = createVessel(14, 5.5, 0xdc2626, 0x1e293b, 'tug');
  tugBoatA.position.set(-158, WATER_Y, 7675);
  const tugBoatB = createVessel(13, 5.2, 0xf59e0b, 0x1e293b, 'tug');
  tugBoatB.position.set(-12, WATER_Y, 7690);
  rootGroup.add(containerShipA, containerShipB, bulkCargoShip, passengerFerry, tugBoatA, tugBoatB);

  // 8. Route 1601 Harbour Express Bus Stop Shelters
  for (const stop of PORT_ROYALE_BUS_STOPS) {
    const shelter = new THREE.Group();
    const pad = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 2.8), quayDeckMat);
    pad.position.set(stop.pos.x, Y + 0.08, stop.pos.z);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.18, 2.4), craneYellowMat);
    roof.position.set(stop.pos.x, Y + 2.9, stop.pos.z);
    shelter.add(pad, roof);
    rootGroup.add(shelter);
  }

  // 9. Coastal Waterfront Palms & Landscaping Trees via InstancedMesh
  const treeCoords: Array<{ x: number; z: number }> = [];
  for (let gx = -342; gx <= 142; gx += 20) {
    for (let gz = 7180; gz <= 7520; gz += 20) {
      if (isClearForPortLandscaping(gx, gz)) {
        treeCoords.push({ x: gx, z: gz });
      }
    }
  }
  if (treeCoords.length > 0) {
    const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.36, 4.5, 7), timberMat, treeCoords.length);
    const frondInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(2.3, 1.8, 7),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8 }),
      treeCoords.length
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < treeCoords.length; i++) {
      const tc = treeCoords[i];
      dummy.position.set(tc.x, Y + 2.25, tc.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tc.x, Y + 4.8, tc.z);
      dummy.scale.set(1.1, 1, 1.1);
      dummy.updateMatrix();
      frondInst.setMatrixAt(i, dummy.matrix);
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    frondInst.instanceMatrix.needsUpdate = true;
    rootGroup.add(trunkInst, frondInst);
  }

  let animSts = 0;
  let animRtg = 0;
  let animFerry = 0;

  return {
    group: rootGroup,
    hingeDoorMeshes,
    update: (timeSec: number, dt: number, ops?: PortRoyaleHarborOperationsEngine) => {
      const stepDt = Math.min(Math.max(dt, 0.001), 0.1);

      if (!ops || ops.isStsCranesActive()) {
        animSts += stepDt * 0.65;
        for (let i = 0; i < stsTrolleys.length; i++) {
          const s = stsTrolleys[i];
          s.trolley.position.x = s.baseX + Math.sin(animSts + s.phase) * 16.0;
          s.trolley.position.y = Math.cos(animSts * 1.4 + s.phase) * 2.8;
        }
      }

      if (!ops || ops.isRtgCranesActive()) {
        animRtg += stepDt * 0.4;
        for (let i = 0; i < rtgCranes.length; i++) {
          const r = rtgCranes[i];
          r.group.position.x = r.baseX + Math.sin(animRtg + r.phase) * 28.0;
        }
      }

      if (!ops || ops.isFerryActive()) {
        animFerry += stepDt * 0.22;
        passengerFerry.position.z = 7645 + Math.sin(animFerry) * 32;
        passengerFerry.rotation.y = Math.cos(animFerry) >= 0 ? 0 : Math.PI;
      }

      // Gentle ocean swell bobbing on berthed cargo fleet & tugboats
      containerShipA.position.y = WATER_Y + Math.sin(timeSec * 0.9) * 0.14;
      containerShipB.position.y = WATER_Y + Math.sin(timeSec * 0.85 + 1.2) * 0.14;
      bulkCargoShip.position.y = WATER_Y + Math.sin(timeSec * 0.8 + 2.4) * 0.16;
      tugBoatA.position.x = -158 + Math.sin(timeSec * 0.35) * 14;
      tugBoatB.position.x = -12 + Math.cos(timeSec * 0.32) * 16;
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
