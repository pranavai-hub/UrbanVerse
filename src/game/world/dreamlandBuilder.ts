import * as THREE from 'three';
import {
  ALL_DREAMLAND_BUILDINGS,
  DREAMLAND_BUS_STOPS,
  DREAMLAND_CENTER,
  DREAMLAND_ROAD_CORRIDORS,
  DREAMLAND_WATER_ZONES,
  DreamlandBuildingSpec,
  DreamlandOperationsEngine,
} from './dreamlandEntertainment';

export interface DreamlandEntertainmentHandle {
  group: THREE.Group;
  hingeDoorMeshes: Map<string, { pivot: THREE.Group; openAngle: number; closedAngle: number; isOpen: boolean }>;
  update: (timeSec: number, dt: number, ops?: DreamlandOperationsEngine) => void;
  dispose: () => void;
}

function isClearForDreamlandFoliage(x: number, z: number): boolean {
  for (const rx of DREAMLAND_ROAD_CORRIDORS.nsXs) {
    if (Math.abs(x - rx) < DREAMLAND_ROAD_CORRIDORS.halfWidth + 4.5) return false;
  }
  for (const rz of DREAMLAND_ROAD_CORRIDORS.ewZs) {
    if (Math.abs(z - rz) < DREAMLAND_ROAD_CORRIDORS.halfWidth + 4.5) return false;
  }
  for (const wz of DREAMLAND_WATER_ZONES) {
    if (x >= wz.minX - 4 && x <= wz.maxX + 4 && z >= wz.minZ - 4 && z <= wz.maxZ + 4) return false;
  }
  // Keep main amusement / theme ride hubs clear
  if (Math.hypot(x - -6660, z - 4560) < 26) return false; // Observation wheel
  if (Math.hypot(x - -6656, z - 4642) < 16) return false; // Carousel
  if (Math.hypot(x - -6548, z - 4590) < 28) return false; // Rollercoaster & swings
  if (Math.hypot(x - -6660, z - 4768) < 18) return false; // Teacup ride
  for (let i = 0; i < ALL_DREAMLAND_BUILDINGS.length; i++) {
    const c = ALL_DREAMLAND_BUILDINGS[i];
    if (x >= c.minX - 4.5 && x <= c.maxX + 4.5 && z >= c.minZ - 4.5 && z <= c.maxZ + 4.5) {
      return false;
    }
  }
  return true;
}

function createEntertainmentFacadeTexture(facadeHex: string, accentHex: string): THREE.Texture {
  if (typeof document === 'undefined') {
    const fallback = new THREE.DataTexture(new Uint8Array([225, 228, 240, 255]), 1, 1);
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
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 256, 12);
    ctx.fillRect(0, 122, 256, 8);
    ctx.fillRect(0, 242, 256, 14);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const wx = 14 + c * 60;
        const wy = 24 + r * 108;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(wx - 2, wy - 2, 40, 74);
        const g = ctx.createLinearGradient(wx, wy, wx, wy + 70);
        g.addColorStop(0, '#bae6fd');
        g.addColorStop(0.5, '#fef08a');
        g.addColorStop(1, '#f472b6');
        ctx.fillStyle = g;
        ctx.fillRect(wx, wy, 36, 70);
        ctx.fillStyle = '#334155';
        ctx.fillRect(wx + 17, wy, 2, 70);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildDreamlandEntertainment(): DreamlandEntertainmentHandle {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'DreamlandEntertainment_Phase24_Redevelopment';

  const Y = DREAMLAND_CENTER.y; // 12.0 m
  const hingeDoorMeshes = new Map<
    string,
    { pivot: THREE.Group; openAngle: number; closedAngle: number; isOpen: boolean }
  >();
  const texturesToDispose: THREE.Texture[] = [];

  // Shared materials
  const parkLawnMat = new THREE.MeshStandardMaterial({ color: 0x4d8b3e, roughness: 0.9 });
  const plazaStoneMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78 });
  const promenadeTileMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.74 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.86 });
  const yellowStripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 });
  const whiteStripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const bikeLaneMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.8 });
  const steelFrameMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.72 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.68 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.28, metalness: 0.78 });
  const neonPinkMat = new THREE.MeshStandardMaterial({
    color: 0xec4899,
    emissive: 0xbe185d,
    emissiveIntensity: 0.55,
    roughness: 0.28,
  });
  const neonCyanMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x0891b2,
    emissiveIntensity: 0.55,
    roughness: 0.28,
  });
  const coasterRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.36, metalness: 0.55 });
  const coasterGoldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.6 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    roughness: 0.14,
    metalness: 0.22,
    transparent: true,
    opacity: 0.84,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    roughness: 0.14,
    metalness: 0.22,
    transparent: true,
    opacity: 0.54,
  });
  const interiorWallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.82 });
  const interiorFloorMat = new THREE.MeshStandardMaterial({ color: 0xd9c2a3, roughness: 0.78 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.78 });

  // 1. Base Park Grounds & Thematic District Pads
  const baseLawn = new THREE.Mesh(new THREE.BoxGeometry(500, 0.2, 500), parkLawnMat);
  baseLawn.position.set(DREAMLAND_CENTER.x, Y - 0.11, DREAMLAND_CENTER.z);
  baseLawn.receiveShadow = true;
  rootGroup.add(baseLawn);

  const centralMidwayPad = new THREE.Mesh(new THREE.BoxGeometry(240, 0.12, 310), promenadeTileMat);
  centralMidwayPad.position.set(-6600, Y - 0.03, 4600);
  centralMidwayPad.receiveShadow = true;
  rootGroup.add(centralMidwayPad);

  const parkingAsphaltPad = new THREE.Mesh(new THREE.BoxGeometry(110, 0.12, 138), asphaltMat);
  parkingAsphaltPad.position.set(-6772, Y - 0.03, 4445);
  parkingAsphaltPad.receiveShadow = true;
  rootGroup.add(parkingAsphaltPad);

  const waterparkDeckPad = new THREE.Mesh(new THREE.BoxGeometry(108, 0.14, 148), plazaStoneMat);
  waterparkDeckPad.position.set(-6428, Y - 0.02, 4600);
  waterparkDeckPad.receiveShadow = true;
  rootGroup.add(waterparkDeckPad);

  // Parking bay white stripe markings in District 1
  for (let row = 0; row < 4; row++) {
    const rz = 4402 + row * 24;
    for (let bay = 0; bay < 6; bay++) {
      const bx = -6814 + bay * 14;
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 7.5), whiteStripeMat);
      line.position.set(bx, Y + 0.04, rz);
      rootGroup.add(line);
    }
  }

  // 2. Boulevard Road Grid, Sidewalks, Cycle Lanes & Dreamland Archways
  for (const rx of DREAMLAND_ROAD_CORRIDORS.nsXs) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(14, 0.14, 470), asphaltMat);
    road.position.set(rx, Y - 0.02, DREAMLAND_CENTER.z);
    road.receiveShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 466), yellowStripeMat);
    stripe.position.set(rx, Y + 0.055, DREAMLAND_CENTER.z);
    const bike = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.02, 466), bikeLaneMat);
    bike.position.set(rx + 6.0, Y + 0.055, DREAMLAND_CENTER.z);
    rootGroup.add(road, stripe, bike);
  }
  for (const rz of DREAMLAND_ROAD_CORRIDORS.ewZs) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(470, 0.14, 14), asphaltMat);
    road.position.set(DREAMLAND_CENTER.x, Y - 0.02, rz);
    road.receiveShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(466, 0.02, 0.28), yellowStripeMat);
    stripe.position.set(DREAMLAND_CENTER.x, Y + 0.055, rz);
    rootGroup.add(road, stripe);
  }

  // Dreamland Grand Entrance Welcome Archway spanning X=-6600 at Z=4528
  const archGroup = new THREE.Group();
  const archLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 12, 12), brassMat);
  archLeft.position.set(-6608.5, Y + 6, 4528);
  const archRight = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 12, 12), brassMat);
  archRight.position.set(-6591.5, Y + 6, 4528);
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(20, 2.6, 2.2), neonPinkMat);
  archBeam.position.set(-6600, Y + 12.2, 4528);
  const archCrown = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.45, 10, 24, Math.PI), neonCyanMat);
  archCrown.position.set(-6600, Y + 12.5, 4528);
  archGroup.add(archLeft, archRight, archBeam, archCrown);
  rootGroup.add(archGroup);

  // 3. 38 Entertainment Buildings (15 Enterable Landmarks w/ Interiors & Walkable Doors + 23 Support Structures)
  const buildStructure = (spec: DreamlandBuildingSpec) => {
    const bGroup = new THREE.Group();
    const w = spec.maxX - spec.minX;
    const d = spec.maxZ - spec.minZ;
    const h = spec.height;
    const cx = (spec.minX + spec.maxX) * 0.5;
    const cz = (spec.minZ + spec.maxZ) * 0.5;

    const tex = createEntertainmentFacadeTexture(spec.facadeHex, spec.accentHex);
    tex.repeat.set(Math.max(1, Math.round(w / 10)), Math.max(1, Math.round(h / 7)));
    texturesToDispose.push(tex);
    const facadeMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72 });
    const accentMat = new THREE.MeshStandardMaterial({ color: spec.accentHex, roughness: 0.42, metalness: 0.25 });

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.35, d + 0.8), plazaStoneMat);
    plinth.position.set(cx, Y + 0.17, cz);
    bGroup.add(plinth);

    if (spec.enterable && spec.walkInDoor) {
      const side = spec.walkInDoor.side;
      const wallT = 0.45;
      const doorW = 3.8;
      const doorH = 3.4;

      const floor = new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, 0.12, d - 0.5), interiorFloorMat);
      floor.position.set(cx, Y + 0.08, cz);
      bGroup.add(floor);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.6, d + 0.6), accentMat);
      roof.position.set(cx, Y + h, cz);
      bGroup.add(roof);

      const buildSolidWall = (wx: number, wz: number, ww: number, wd: number) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(ww, h, wd), facadeMat);
        m.position.set(wx, Y + h * 0.5, wz);
        m.castShadow = true;
        bGroup.add(m);
      };
      const buildDoorWall = (wx: number, wz: number, totalLen: number, isNS: boolean) => {
        const seg = Math.max(1, (totalLen - doorW) * 0.5);
        if (isNS) {
          buildSolidWall(wx - (doorW * 0.5 + seg * 0.5), wz, seg, wallT);
          buildSolidWall(wx + (doorW * 0.5 + seg * 0.5), wz, seg, wallT);
          const transom = new THREE.Mesh(new THREE.BoxGeometry(doorW, Math.max(1, h - doorH), wallT), facadeMat);
          transom.position.set(wx, Y + doorH + (h - doorH) * 0.5, wz);
          bGroup.add(transom);
        } else {
          buildSolidWall(wx, wz - (doorW * 0.5 + seg * 0.5), wallT, seg);
          buildSolidWall(wx, wz + (doorW * 0.5 + seg * 0.5), wallT, seg);
          const transom = new THREE.Mesh(new THREE.BoxGeometry(wallT, Math.max(1, h - doorH), doorW), facadeMat);
          transom.position.set(wx, Y + doorH + (h - doorH) * 0.5, wz);
          bGroup.add(transom);
        }
      };

      if (side === 'north') buildDoorWall(cx, spec.minZ + wallT * 0.5, w, true);
      else buildSolidWall(cx, spec.minZ + wallT * 0.5, w, wallT);

      if (side === 'south') buildDoorWall(cx, spec.maxZ - wallT * 0.5, w, true);
      else buildSolidWall(cx, spec.maxZ - wallT * 0.5, w, wallT);

      if (side === 'west') buildDoorWall(spec.minX + wallT * 0.5, cz, d, false);
      else buildSolidWall(spec.minX + wallT * 0.5, cz, wallT, d);

      if (side === 'east') buildDoorWall(spec.maxX - wallT * 0.5, cz, d, false);
      else buildSolidWall(spec.maxX - wallT * 0.5, cz, wallT, d);

      // Hinge door mesh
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

      // Second floor mezzanine deck if floors >= 2
      if ((spec.floors ?? 1) >= 2) {
        const mez = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, 0.22, d * 0.72), interiorWallMat);
        mez.position.set(cx, Y + 4.15, cz);
        bGroup.add(mez);
      }

      // Signature interior furnishings
      const counter = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 1.4), woodMat);
      counter.position.set(cx, Y + 0.6, cz - d * 0.18);
      bGroup.add(counter);

      if (spec.archetype === 'arcade_hall') {
        for (let a = -2; a <= 2; a++) {
          const cab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.9), a % 2 === 0 ? neonPinkMat : neonCyanMat);
          cab.position.set(cx + a * 3.0, Y + 1.05, cz + 2.2);
          bGroup.add(cab);
        }
      } else if (spec.archetype === 'cinema_multiplex' || spec.archetype === 'theatre_hall') {
        const screen = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 5.2, 0.35), neonCyanMat);
        screen.position.set(cx, Y + 4.2, cz - d * 0.36);
        bGroup.add(screen);
        for (let r = 0; r < 3; r++) {
          const seatRow = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 0.85, 1.2), neonPinkMat);
          seatRow.position.set(cx, Y + 0.5 + r * 0.45, cz + 1.5 + r * 3.2);
          bGroup.add(seatRow);
        }
      } else if (spec.archetype === 'resort_hotel') {
        const bed = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.85, 3.6), coasterRedMat);
        bed.position.set(cx - 5.0, Y + 0.5, cz + 1.5);
        bGroup.add(bed);
      } else if (spec.archetype === 'food_hall' || spec.archetype === 'retro_diner') {
        for (let t = -1; t <= 1; t++) {
          const tbl = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.85, 10), plazaStoneMat);
          tbl.position.set(cx + t * 5.0, Y + 0.48, cz + 2.8);
          bGroup.add(tbl);
        }
      }
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), facadeMat);
      body.position.set(cx, Y + h * 0.5, cz);
      body.castShadow = true;
      bGroup.add(body);
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.8, d + 0.5), accentMat);
      band.position.set(cx, Y + h - 0.4, cz);
      bGroup.add(band);
    }

    // Distinct architectural roof features
    if (spec.roofType === 'castle_turret') {
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.0, h + 5.5, 10), facadeMat);
          turret.position.set(cx + sx * (w * 0.44), Y + (h + 5.5) * 0.5, cz + sz * (d * 0.44));
          const spire = new THREE.Mesh(new THREE.ConeGeometry(2.3, 5.2, 10), accentMat);
          spire.position.set(turret.position.x, Y + h + 7.8, turret.position.z);
          bGroup.add(turret, spire);
        }
      }
    } else if (spec.roofType === 'dome') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(Math.min(w, d) * 0.38, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
        glassMat
      );
      dome.position.set(cx, Y + h + 0.2, cz);
      bGroup.add(dome);
    } else if (spec.roofType === 'tented') {
      const tent = new THREE.Mesh(new THREE.ConeGeometry(Math.min(w, d) * 0.48, 4.8, 8), accentMat);
      tent.position.set(cx, Y + h + 2.4, cz);
      bGroup.add(tent);
    } else if (spec.roofType === 'gabled') {
      const gable = new THREE.Mesh(new THREE.ConeGeometry(Math.min(w, d) * 0.56, 4.2, 4), accentMat);
      gable.rotation.y = Math.PI * 0.25;
      gable.position.set(cx, Y + h + 2.1, cz);
      bGroup.add(gable);
    }

    rootGroup.add(bGroup);
  };

  for (const b of ALL_DREAMLAND_BUILDINGS) {
    buildStructure(b);
  }

  // 4. Interactive Animated Amusement Park Attractions
  // A) Dreamland Sky Eye Observation Wheel (-6660, Y, 4560) — 46m tall
  const wheelCenter = new THREE.Vector3(-6660, Y + 24.5, 4560);
  const wheelStand = new THREE.Group();
  for (const dz of [-4.2, 4.2]) {
    for (const dir of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.8, 27, 10), steelFrameMat);
      leg.position.set(wheelCenter.x + dir * 7.2, Y + 12.2, wheelCenter.z + dz);
      leg.rotation.z = dir * 0.28;
      wheelStand.add(leg);
    }
  }
  const wheelPlatform = new THREE.Mesh(new THREE.BoxGeometry(22, 0.8, 16), promenadeTileMat);
  wheelPlatform.position.set(wheelCenter.x, Y + 0.4, wheelCenter.z);
  wheelStand.add(wheelPlatform);
  rootGroup.add(wheelStand);

  const obsWheelRotor = new THREE.Group();
  obsWheelRotor.position.copy(wheelCenter);
  const wheelRimA = new THREE.Mesh(new THREE.TorusGeometry(19.5, 0.42, 10, 32), neonPinkMat);
  wheelRimA.position.z = -2.2;
  const wheelRimB = new THREE.Mesh(new THREE.TorusGeometry(19.5, 0.42, 10, 32), neonCyanMat);
  wheelRimB.position.z = 2.2;
  const wheelAxle = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 7.5, 12), brassMat);
  wheelAxle.rotation.x = Math.PI * 0.5;
  obsWheelRotor.add(wheelRimA, wheelRimB, wheelAxle);

  const gondolaPivots: THREE.Group[] = [];
  const gondolaPalette = [0xf43f5e, 0xf59e0b, 0x10b981, 0x3b82f6, 0xa855f7, 0x06b6d4];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 19.5, 6), steelFrameMat);
    spoke.position.set(Math.cos(a) * 9.75, Math.sin(a) * 9.75, 0);
    spoke.rotation.z = a - Math.PI * 0.5;
    obsWheelRotor.add(spoke);

    const gPivot = new THREE.Group();
    gPivot.position.set(Math.cos(a) * 19.5, Math.sin(a) * 19.5, 0);
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 2.5, 3.2),
      new THREE.MeshStandardMaterial({ color: gondolaPalette[i % gondolaPalette.length], roughness: 0.4 })
    );
    cabin.position.y = -1.6;
    const cabinGlass = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.1, 3.3), glassMat);
    cabinGlass.position.y = -1.2;
    gPivot.add(cabin, cabinGlass);
    obsWheelRotor.add(gPivot);
    gondolaPivots.push(gPivot);
  }
  rootGroup.add(obsWheelRotor);

  // B) Dragonfire Steel Roller Coaster (-6548, Y, 4592) — Curved closed loop track + 4-car animated train
  const coasterCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-6576, Y + 2.5, 4590),
      new THREE.Vector3(-6562, Y + 18.0, 4574),
      new THREE.Vector3(-6536, Y + 25.0, 4580),
      new THREE.Vector3(-6516, Y + 9.0, 4596),
      new THREE.Vector3(-6534, Y + 14.5, 4614),
      new THREE.Vector3(-6564, Y + 7.5, 4610),
    ],
    true
  );
  const coasterTrack = new THREE.Mesh(new THREE.TubeGeometry(coasterCurve, 84, 0.48, 8, true), coasterRedMat);
  rootGroup.add(coasterTrack);
  for (let s = 0; s < 14; s++) {
    const pt = coasterCurve.getPointAt(s / 14);
    const colH = Math.max(1.5, pt.y - Y);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, colH, 8), steelFrameMat);
    col.position.set(pt.x, Y + colH * 0.5, pt.z);
    rootGroup.add(col);
  }
  const coasterTrainCars: THREE.Group[] = [];
  for (let c = 0; c < 4; c++) {
    const carGroup = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.25, 3.1), c === 0 ? coasterGoldMat : coasterRedMat);
    carGroup.add(hull);
    rootGroup.add(carGroup);
    coasterTrainCars.push(carGroup);
  }

  // C) Grand Brass Carousel (-6656, Y, 4642)
  const carouselGroup = new THREE.Group();
  carouselGroup.position.set(-6656, Y, 4642);
  const carouselDeck = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.6, 0.7, 24), promenadeTileMat);
  carouselDeck.position.y = 0.35;
  const carouselCol = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 7.6, 16), brassMat);
  carouselCol.position.y = 4.0;
  const carouselCanopy = new THREE.Mesh(new THREE.ConeGeometry(10.2, 3.6, 16), neonPinkMat);
  carouselCanopy.position.y = 9.0;
  carouselGroup.add(carouselDeck, carouselCol, carouselCanopy);

  const carouselHorses: Array<{ mesh: THREE.Group; baseY: number; phase: number }> = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const hx = Math.cos(a) * 6.8;
    const hz = Math.sin(a) * 6.8;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 7.2, 6), brassMat);
    pole.position.set(hx, 4.1, hz);
    carouselGroup.add(pole);

    const horse = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.85, 1.8),
      new THREE.MeshStandardMaterial({ color: gondolaPalette[i % gondolaPalette.length], roughness: 0.45 })
    );
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.75, 0.6), whiteStripeMat);
    head.position.set(0, 0.55, 0.8);
    horse.add(body, head);
    horse.position.set(hx, 2.3, hz);
    horse.rotation.y = -a + Math.PI * 0.5;
    carouselGroup.add(horse);
    carouselHorses.push({ mesh: horse, baseY: 2.3, phase: i * 0.85 });
  }
  rootGroup.add(carouselGroup);

  // D) Skyfall Hyper-Drop Tower (-6626, Y, 4634) — 38m spire + reciprocating carriage
  const dropMast = new THREE.Mesh(new THREE.BoxGeometry(2.6, 38, 2.6), steelFrameMat);
  dropMast.position.set(-6626, Y + 19, 4634);
  const dropCrown = new THREE.Mesh(new THREE.ConeGeometry(3.2, 4.2, 8), neonPinkMat);
  dropCrown.position.set(-6626, Y + 39.8, 4634);
  const dropCarriage = new THREE.Group();
  const carriageRing = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.55, 8, 16), coasterGoldMat);
  carriageRing.rotation.x = Math.PI * 0.5;
  dropCarriage.add(carriageRing);
  dropCarriage.position.set(-6626, Y + 3.2, 4634);
  rootGroup.add(dropMast, dropCrown, dropCarriage);

  // E) Rainbow Twin Ferris Wheel (-6688, Y, 4638)
  const ferrisStand = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.2, 13.5, 8), steelFrameMat);
  ferrisStand.position.set(-6688, Y + 6.7, 4638);
  const ferrisRotor = new THREE.Group();
  ferrisRotor.position.set(-6688, Y + 12.2, 4638);
  const ferrisRim = new THREE.Mesh(new THREE.TorusGeometry(9.6, 0.3, 8, 24), coasterGoldMat);
  ferrisRotor.add(ferrisRim);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const basket = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 1.4, 1.8),
      new THREE.MeshStandardMaterial({ color: gondolaPalette[i % gondolaPalette.length], roughness: 0.4 })
    );
    basket.position.set(Math.cos(a) * 9.6, Math.sin(a) * 9.6, 0);
    ferrisRotor.add(basket);
  }
  rootGroup.add(ferrisStand, ferrisRotor);

  // F) Starburst Flying Swing Ride (-6516, Y, 4588)
  const swingTower = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 14, 12), neonCyanMat);
  swingTower.position.set(-6516, Y + 7, 4588);
  const swingCrown = new THREE.Group();
  swingCrown.position.set(-6516, Y + 14.2, 4588);
  const swingCap = new THREE.Mesh(new THREE.ConeGeometry(7.2, 2.4, 12), coasterGoldMat);
  swingCrown.add(swingCap);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.9), neonPinkMat);
    chair.position.set(Math.cos(a) * 6.5, -5.2, Math.sin(a) * 6.5);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5.4, 4), steelFrameMat);
    chain.position.set(Math.cos(a) * 6.2, -2.5, Math.sin(a) * 6.2);
    swingCrown.add(chair, chain);
  }
  rootGroup.add(swingTower, swingCrown);

  // G) Neon Bumper Cars Arena Rink (floor pad + 6 oscillating bumper cars outside/around Bumper Pavilion -6548, 4548)
  const bumperCarts: Array<{ mesh: THREE.Mesh; baseX: number; baseZ: number; phase: number }> = [];
  for (let i = 0; i < 6; i++) {
    const cart = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.9, 2.4),
      new THREE.MeshStandardMaterial({ color: gondolaPalette[i % gondolaPalette.length], roughness: 0.35 })
    );
    const bx = -6564 + i * 6.2;
    const bz = 4548;
    cart.position.set(bx, Y + 0.55, bz);
    rootGroup.add(cart);
    bumperCarts.push({ mesh: cart, baseX: bx, baseZ: bz, phase: i * 1.3 });
  }

  // H) WonderSpin Family Teacup Ride (-6660, Y, 4768)
  const teacupPlatform = new THREE.Group();
  teacupPlatform.position.set(-6660, Y + 0.35, 4768);
  const teaDisk = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.6, 0.5, 20), promenadeTileMat);
  teacupPlatform.add(teaDisk);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 1.1, 1.3, 12),
      new THREE.MeshStandardMaterial({ color: gondolaPalette[i % gondolaPalette.length], roughness: 0.4 })
    );
    cup.position.set(Math.cos(a) * 5.0, 0.9, Math.sin(a) * 5.0);
    teacupPlatform.add(cup);
  }
  rootGroup.add(teacupPlatform);

  // I) Dreamland Miniature Park Express (curved loop rail & animated loco + 2 coaches around Main Amusement District)
  const trainCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-6692, Y + 0.55, 4652),
      new THREE.Vector3(-6696, Y + 0.55, 4565),
      new THREE.Vector3(-6636, Y + 0.55, 4565),
      new THREE.Vector3(-6628, Y + 0.55, 4660),
    ],
    true
  );
  const trainRailMesh = new THREE.Mesh(new THREE.TubeGeometry(trainCurve, 64, 0.22, 6, true), darkIronMat);
  rootGroup.add(trainRailMesh);
  const miniTrainCars: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const cg = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 1.8, 3.6),
      i === 0 ? coasterRedMat : coasterGoldMat
    );
    box.position.y = 0.9;
    cg.add(box);
    rootGroup.add(cg);
    miniTrainCars.push(cg);
  }

  // 5. Aquaria Water Park (Wave Pool, Lazy River, Twin Spiral Water Slides, Cabanas & Lifeguard Tower)
  for (const wz of DREAMLAND_WATER_ZONES) {
    const waterMesh = new THREE.Mesh(
      new THREE.BoxGeometry(wz.maxX - wz.minX, 0.25, wz.maxZ - wz.minZ),
      waterMat
    );
    waterMesh.position.set((wz.minX + wz.maxX) * 0.5, Y + 0.08, (wz.minZ + wz.maxZ) * 0.5);
    rootGroup.add(waterMesh);
  }
  // Twin curved spiral water slide tubes into Wave Pool
  for (let s = 0; s < 2; s++) {
    const offX = s === 0 ? -6442 : -6426;
    const slideCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(offX, Y + 12.5, 4578),
      new THREE.Vector3(offX + (s === 0 ? -7 : 7), Y + 8.5, 4568),
      new THREE.Vector3(offX - (s === 0 ? -4 : 4), Y + 4.5, 4558),
      new THREE.Vector3(offX, Y + 0.9, 4548),
    ]);
    const slideMesh = new THREE.Mesh(
      new THREE.TubeGeometry(slideCurve, 28, 0.85, 8, false),
      s === 0 ? neonPinkMat : neonCyanMat
    );
    rootGroup.add(slideMesh);
  }
  const slideTower = new THREE.Mesh(new THREE.BoxGeometry(10, 13, 6), steelFrameMat);
  slideTower.position.set(-6434, Y + 6.5, 4578);
  rootGroup.add(slideTower);

  // Poolside colorful loungers
  for (let i = 0; i < 6; i++) {
    const lounger = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 2.3), whiteStripeMat);
    lounger.position.set(-6456 + i * 6.5, Y + 0.25, 4618);
    rootGroup.add(lounger);
  }

  // 6. Route 1401 Dreamland Park Tram Bus Stop Shelters
  for (const stop of DREAMLAND_BUS_STOPS) {
    const shelter = new THREE.Group();
    const pad = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.16, 3.0), plazaStoneMat);
    pad.position.set(stop.pos.x, Y + 0.08, stop.pos.z);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 2.6), neonCyanMat);
    roof.position.set(stop.pos.x, Y + 3.0, stop.pos.z);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.5, 0.7), woodMat);
    bench.position.set(stop.pos.x, Y + 0.4, stop.pos.z);
    shelter.add(pad, roof, bench);
    rootGroup.add(shelter);
  }

  // 7. Instanced Trees (Palm, Broadleaf Shade, Decorative Conifer & Street Lamps)
  const treePositions: Array<{ x: number; z: number; kind: number }> = [];
  for (let gx = -6822; gx <= -6378; gx += 18) {
    for (let gz = 4378; gz <= 4822; gz += 18) {
      const jx = gx + (((Math.abs(gx * 17 + gz * 31) % 10) - 5) * 0.8);
      const jz = gz + (((Math.abs(gx * 29 + gz * 13) % 10) - 5) * 0.8);
      if (isClearForDreamlandFoliage(jx, jz)) {
        treePositions.push({ x: jx, z: jz, kind: Math.abs(gx + gz) % 3 });
      }
    }
  }
  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.45, 4.4, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 });
  const canopyGeo = new THREE.DodecahedronGeometry(2.5, 1);
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.82 });
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  if (treePositions.length > 0) {
    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treePositions.length);
    for (let i = 0; i < treePositions.length; i++) {
      const tp = treePositions[i];
      const sc = 0.85 + (i % 5) * 0.14;
      dummy.position.set(tp.x, Y + 2.2 * sc, tp.z);
      dummy.scale.set(sc, sc, sc);
      dummy.rotation.set(0, (i * 0.7) % (Math.PI * 2), 0);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tp.x, Y + 4.8 * sc, tp.z);
      dummy.scale.set(
        tp.kind === 1 ? sc * 1.25 : sc,
        tp.kind === 2 ? sc * 1.4 : sc * 0.9,
        tp.kind === 1 ? sc * 1.25 : sc
      );
      dummy.updateMatrix();
      canopyInst.setMatrixAt(i, dummy.matrix);
      color.setHex(tp.kind === 0 ? 0x16a34a : tp.kind === 1 ? 0x22c55e : 0x15803d);
      canopyInst.setColorAt(i, color);
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceMatrix.needsUpdate = true;
    if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
    rootGroup.add(trunkInst, canopyInst);
  }

  // Reusable temporaries for allocation-free animation update
  const _pt = new THREE.Vector3();
  const _tan = new THREE.Vector3();
  const _look = new THREE.Vector3();
  let animWheel = 0;
  let animCoaster = 0;
  let animCarousel = 0;
  let animDrop = 0;
  let animFerris = 0;
  let animSwing = 0;
  let animTrain = 0;

  return {
    group: rootGroup,
    hingeDoorMeshes,
    update: (timeSec: number, dt: number, ops?: DreamlandOperationsEngine) => {
      const stepDt = Math.min(Math.max(dt, 0.001), 0.1);

      if (!ops || ops.isRideRunning('observation_wheel')) {
        animWheel += stepDt * 0.22;
        obsWheelRotor.rotation.z = animWheel;
        for (let i = 0; i < gondolaPivots.length; i++) {
          gondolaPivots[i].rotation.z = -animWheel;
        }
      }

      if (!ops || ops.isRideRunning('roller_coaster')) {
        animCoaster = (animCoaster + stepDt * 0.14) % 1;
        for (let c = 0; c < coasterTrainCars.length; c++) {
          const u = (animCoaster - c * 0.024 + 1) % 1;
          coasterCurve.getPointAt(u, _pt);
          coasterCurve.getTangentAt(u, _tan);
          coasterTrainCars[c].position.copy(_pt);
          _look.copy(_pt).add(_tan);
          coasterTrainCars[c].lookAt(_look);
        }
      }

      if (!ops || ops.isRideRunning('carousel')) {
        animCarousel += stepDt * 0.58;
        carouselGroup.rotation.y = animCarousel;
        for (let i = 0; i < carouselHorses.length; i++) {
          const h = carouselHorses[i];
          h.mesh.position.y = h.baseY + Math.sin(animCarousel * 2.5 + h.phase) * 0.55;
        }
      }

      if (!ops || ops.isRideRunning('drop_tower')) {
        animDrop += stepDt * 0.85;
        const cycle = (Math.sin(animDrop) + 1) * 0.5;
        const shaped = Math.pow(cycle, 2.2);
        dropCarriage.position.y = Y + 3.0 + shaped * 31.5;
      }

      if (!ops || ops.isRideRunning('ferris_wheel')) {
        animFerris += stepDt * 0.42;
        ferrisRotor.rotation.z = -animFerris;
      }

      if (!ops || ops.isRideRunning('swing_ride')) {
        animSwing += stepDt * 1.1;
        swingCrown.rotation.y = animSwing;
        swingCrown.rotation.z = Math.sin(animSwing * 0.4) * 0.14;
      }

      if (!ops || ops.isRideRunning('bumper_cars')) {
        for (let i = 0; i < bumperCarts.length; i++) {
          const bc = bumperCarts[i];
          bc.mesh.position.x = bc.baseX + Math.sin(timeSec * 1.6 + bc.phase) * 2.1;
          bc.mesh.position.z = bc.baseZ + Math.cos(timeSec * 1.3 + bc.phase) * 2.4;
          bc.mesh.rotation.y = timeSec * 0.9 + bc.phase;
        }
      }

      if (!ops || ops.isRideRunning('family_teacups')) {
        teacupPlatform.rotation.y = timeSec * 0.9;
      }

      if (!ops || ops.isRideRunning('mini_train')) {
        animTrain = (animTrain + stepDt * 0.065) % 1;
        for (let c = 0; c < miniTrainCars.length; c++) {
          const u = (animTrain - c * 0.025 + 1) % 1;
          trainCurve.getPointAt(u, _pt);
          trainCurve.getTangentAt(u, _tan);
          miniTrainCars[c].position.set(_pt.x, Y + 0.15, _pt.z);
          _look.set(_pt.x + _tan.x, Y + 0.15, _pt.z + _tan.z);
          miniTrainCars[c].lookAt(_look);
        }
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
