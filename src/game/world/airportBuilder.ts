import * as THREE from 'three';
import {
  AIRPORT_BUS_STOPS,
  AIRPORT_CENTER,
  AIRPORT_LANDMARK_BUILDINGS,
  AIRPORT_LANDSIDE_ROADS,
  AIRPORT_RUNWAYS,
  AIRPORT_TAXIWAYS,
  ALL_AIRPORT_BUILDINGS,
  AirportBuildingSpec,
} from './urbanverseAirport';

export interface AirportHandle {
  group: THREE.Group;
  hingeDoorMeshes: Map<string, { pivot: THREE.Group; openAngle: number; closedAngle: number; isOpen: boolean }>;
  update: (timeSec: number, dt: number) => void;
  dispose: () => void;
}

function createTerminalGlassTexture(facadeHex: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = facadeHex;
    ctx.fillRect(0, 0, 256, 256);
    // Steel mullion curtain wall & glowing departure concourse glass
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(0.45, '#bae6fd');
    grad.addColorStop(0.75, '#fef3c7');
    grad.addColorStop(1, '#334155');
    ctx.fillStyle = grad;
    ctx.fillRect(8, 18, 240, 210);
    // Horizontal & vertical structural mullions
    ctx.fillStyle = '#1e293b';
    for (let x = 0; x <= 256; x += 32) {
      ctx.fillRect(x, 0, 4, 256);
    }
    ctx.fillRect(0, 122, 256, 8);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 256, 16);
    ctx.fillRect(0, 232, 256, 24);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFlightBoardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, 512, 42);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('URBANVERSE INTL DEPARTURES', 24, 28);
    ctx.font = 'bold 18px monospace';
    const rows = [
      ['UV-402', 'METROVALE HUB', 'A2', 'BOARDING', '#38bdf8'],
      ['UV-815', 'PARADISE INTL', 'A4', 'ON TIME', '#4ade80'],
      ['UV-108', 'VICE BAY EXP', 'B1', 'FINAL CALL', '#facc15'],
      ['UV-612', 'SILVERHORN', 'B2', 'ON TIME', '#4ade80'],
      ['UV-904', 'CARGO WEST', 'C1', 'LOADING', '#fb923c'],
    ];
    rows.forEach(([fl, dest, gate, st, col], idx) => {
      const y = 78 + idx * 36;
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(fl, 22, y);
      ctx.fillText(dest, 118, y);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(gate, 308, y);
      ctx.fillStyle = col;
      ctx.fillText(st, 368, y);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildDetailedAircraftMesh(
  variant: 'widebody' | 'narrowbody' | 'regional' | 'cargo',
  liveryColor: number,
  accentColor: number
): THREE.Group {
  const grp = new THREE.Group();
  const scale =
    variant === 'widebody' ? 1.18 : variant === 'cargo' ? 1.12 : variant === 'narrowbody' ? 0.88 : 0.62;

  const hullMat = new THREE.MeshStandardMaterial({ color: liveryColor, roughness: 0.35, metalness: 0.25 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.4, metalness: 0.2 });
  const wingMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.4, metalness: 0.35 });
  const engineMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.55 });
  const cockpitMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.5 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });

  // Cylindrical fuselage + nose cone + tapered tail cone (oriented facing +Z)
  const fuselageLen = 28 * scale;
  const radius = 2.0 * scale;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, fuselageLen, 14), hullMat);
  body.rotation.x = Math.PI * 0.5;
  body.position.y = 3.2 * scale;

  const nose = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 10), hullMat);
  nose.scale.set(1, 0.92, 1.85);
  nose.position.set(0, 3.15 * scale, fuselageLen * 0.5);

  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.45, radius * 0.42, radius * 0.95), cockpitMat);
  cockpit.position.set(0, 3.65 * scale, fuselageLen * 0.5 + 1.0 * scale);

  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(radius, 7.5 * scale, 12), hullMat);
  tailCone.rotation.x = -Math.PI * 0.5;
  tailCone.position.set(0, 3.45 * scale, -fuselageLen * 0.5 - 3.6 * scale);

  // Swept main wings + winglets
  const wingSpan = 28 * scale;
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(wingSpan * 0.5, 0.42 * scale, 4.8 * scale), wingMat);
  wingL.position.set(-wingSpan * 0.26, 2.75 * scale, -1.2 * scale);
  wingL.rotation.y = 0.24;
  const wingR = new THREE.Mesh(new THREE.BoxGeometry(wingSpan * 0.5, 0.42 * scale, 4.8 * scale), wingMat);
  wingR.position.set(wingSpan * 0.26, 2.75 * scale, -1.2 * scale);
  wingR.rotation.y = -0.24;

  // Winglets
  for (const side of [-1, 1]) {
    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.28 * scale, 2.2 * scale, 1.6 * scale), accentMat);
    winglet.position.set(side * (wingSpan * 0.49), 3.7 * scale, -2.9 * scale);
    grp.add(winglet);
  }

  // Twin under-wing turbofan engines
  for (const side of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.85 * scale, 0.78 * scale, 3.6 * scale, 10), engineMat);
    pod.rotation.x = Math.PI * 0.5;
    pod.position.set(side * 5.8 * scale, 1.95 * scale, 0.8 * scale);
    const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.9 * scale, 0.9 * scale, 0.4 * scale, 10), accentMat);
    intake.rotation.x = Math.PI * 0.5;
    intake.position.set(side * 5.8 * scale, 1.95 * scale, 2.5 * scale);
    grp.add(pod, intake);
  }

  // Vertical tail fin + horizontal stabilizers
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.42 * scale, 6.2 * scale, 4.4 * scale), accentMat);
  tailFin.position.set(0, 6.6 * scale, -fuselageLen * 0.5 - 2.2 * scale);
  tailFin.rotation.x = -0.25;

  const hStab = new THREE.Mesh(new THREE.BoxGeometry(10.5 * scale, 0.32 * scale, 2.6 * scale), wingMat);
  hStab.position.set(0, 3.8 * scale, -fuselageLen * 0.5 - 3.0 * scale);

  // Tricycle landing gear struts & wheels
  const gearPositions: [number, number][] = [
    [0, fuselageLen * 0.36],
    [-3.2 * scale, -1.5 * scale],
    [3.2 * scale, -1.5 * scale],
  ];
  for (const [gx, gz] of gearPositions) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.16 * scale, 2.2 * scale, 6), engineMat);
    strut.position.set(gx, 1.2 * scale, gz);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.55 * scale, 0.55 * scale, 0.45 * scale, 8), tireMat);
    wheel.rotation.z = Math.PI * 0.5;
    wheel.position.set(gx, 0.55 * scale, gz);
    grp.add(strut, wheel);
  }

  grp.add(body, nose, cockpit, tailCone, wingL, wingR, tailFin, hStab);
  return grp;
}

export function buildUrbanverseAirport(): AirportHandle {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'UrbanverseAirport_Phase20_Redevelopment';

  const Y = AIRPORT_CENTER.y; // 12.0 m
  const hingeDoorMeshes = new Map<
    string,
    { pivot: THREE.Group; openAngle: number; closedAngle: number; isOpen: boolean }
  >();
  const texturesToDispose: THREE.Texture[] = [];

  // Shared aviation materials
  const turfMat = new THREE.MeshStandardMaterial({ color: 0x4b7438, roughness: 0.94 });
  const concreteApronMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
  const runwayAsphaltMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82 });
  const taxiwayMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.84 });
  const landsideRoadMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.85 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.8 });
  const whiteMarkingMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const yellowMarkingMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.6 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    roughness: 0.14,
    metalness: 0.28,
    transparent: true,
    opacity: 0.56,
  });
  const shelterGlassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.14,
    metalness: 0.12,
    transparent: true,
    opacity: 0.32,
  });
  const interiorFloorMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 });
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6, metalness: 0.5 });

  // ============================================================================
  // 1. FLAT AVIATION FIELD PLATE, CONCRETE APRONS & PERIMETER SAFETY FENCING
  // ============================================================================
  const airfieldGround = new THREE.Mesh(new THREE.BoxGeometry(900, 0.36, 620), turfMat);
  airfieldGround.position.set(AIRPORT_CENTER.x, Y - 0.18, AIRPORT_CENTER.z);
  airfieldGround.receiveShadow = true;
  rootGroup.add(airfieldGround);

  // Main Aircraft Parking Apron (spanning International Gates A1-A4, Domestic B1-B4 & Cargo)
  const mainApron = new THREE.Mesh(new THREE.BoxGeometry(740, 0.12, 165), concreteApronMat);
  mainApron.position.set(AIRPORT_CENTER.x, Y + 0.02, -2468);
  mainApron.receiveShadow = true;
  rootGroup.add(mainApron);

  // Landside Terminal Forecourt & Pedestrian Departures Plaza (connects Terminals & Route 1001 Curb)
  const terminalForecourt = new THREE.Mesh(new THREE.BoxGeometry(740, 0.12, 58), sidewalkMat);
  terminalForecourt.position.set(AIRPORT_CENTER.x, Y + 0.025, -2364);
  terminalForecourt.receiveShadow = true;
  rootGroup.add(terminalForecourt);

  // Perimeter security fence posts & rails along north/south/east/west edges
  const fenceNS = new THREE.BoxGeometry(880, 2.4, 0.24);
  for (const fz of [-2696, -2104]) {
    const f = new THREE.Mesh(fenceNS, fenceMat);
    f.position.set(AIRPORT_CENTER.x, Y + 1.2, fz);
    rootGroup.add(f);
  }

  // ============================================================================
  // 2. DUAL PARALLEL RUNWAYS (09L/27R & 09R/27L), MARKINGS & TAXIWAY NETWORK
  // ============================================================================
  for (const rwy of AIRPORT_RUNWAYS) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(rwy.length, 0.16, rwy.width), runwayAsphaltMat);
    slab.position.set(rwy.centerX, Y + 0.04, rwy.centerZ);
    slab.receiveShadow = true;
    rootGroup.add(slab);

    // Side edge lines
    for (const sz of [-rwy.width * 0.46, rwy.width * 0.46]) {
      const edge = new THREE.Mesh(new THREE.BoxGeometry(rwy.length - 8, 0.18, 0.55), whiteMarkingMat);
      edge.position.set(rwy.centerX, Y + 0.05, rwy.centerZ + sz);
      rootGroup.add(edge);
    }

    // Piano-key threshold markings at both west & east ends
    for (const endX of [rwy.minX + 18, rwy.maxX - 18]) {
      for (let k = -4; k <= 4; k++) {
        if (k === 0) continue;
        const key = new THREE.Mesh(new THREE.BoxGeometry(16, 0.18, 1.8), whiteMarkingMat);
        key.position.set(endX, Y + 0.055, rwy.centerZ + k * 3.8);
        rootGroup.add(key);
      }
    }

    // Aiming point blocks + dashed centerline
    for (const aimX of [rwy.minX + 86, rwy.maxX - 86]) {
      for (const side of [-7.5, 7.5]) {
        const aim = new THREE.Mesh(new THREE.BoxGeometry(28, 0.18, 4.2), whiteMarkingMat);
        aim.position.set(aimX, Y + 0.055, rwy.centerZ + side);
        rootGroup.add(aim);
      }
    }
    const dashCount = Math.floor((rwy.length - 120) / 30);
    for (let d = 0; d < dashCount; d++) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(14, 0.18, 0.7), whiteMarkingMat);
      dash.position.set(rwy.minX + 66 + d * 30, Y + 0.055, rwy.centerZ);
      rootGroup.add(dash);
    }
  }

  // Parallel Taxiway Alpha & 4 Rapid-Exit Connector Taxiways with Yellow Centerlines
  for (const twy of AIRPORT_TAXIWAYS) {
    const w = twy.maxX - twy.minX;
    const d = twy.maxZ - twy.minZ;
    const cx = (twy.minX + twy.maxX) * 0.5;
    const cz = (twy.minZ + twy.maxZ) * 0.5;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.15, d), taxiwayMat);
    mesh.position.set(cx, Y + 0.04, cz);
    rootGroup.add(mesh);
    const line = new THREE.Mesh(
      w > d ? new THREE.BoxGeometry(w - 6, 0.17, 0.45) : new THREE.BoxGeometry(0.45, 0.17, d - 6),
      yellowMarkingMat
    );
    line.position.set(cx, Y + 0.05, cz);
    rootGroup.add(line);
  }

  // Instanced Runway Edge Lights & Taxiway Blue Lights
  const rwyLightGeo = new THREE.SphereGeometry(0.32, 6, 6);
  const rwyLightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const rwyLights = new THREE.InstancedMesh(rwyLightGeo, rwyLightMat, 48);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 24; i++) {
    const lx = -17800 + i * 34.5;
    dummy.position.set(lx, Y + 0.45, -2659);
    dummy.updateMatrix();
    rwyLights.setMatrixAt(i * 2, dummy.matrix);
    dummy.position.set(lx, Y + 0.45, -2613);
    dummy.updateMatrix();
    rwyLights.setMatrixAt(i * 2 + 1, dummy.matrix);
  }
  rwyLights.instanceMatrix.needsUpdate = true;
  rootGroup.add(rwyLights);

  // Landside Access Boulevards, Departures Drop-Off Lanes & Connector Roads
  for (const rz of [AIRPORT_LANDSIDE_ROADS.mainLoopZ, AIRPORT_LANDSIDE_ROADS.southAccessZ]) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(840, 0.14, 16), landsideRoadMat);
    road.position.set(AIRPORT_CENTER.x, Y + 0.04, rz);
    rootGroup.add(road);
    for (const side of [-9.4, 9.4]) {
      const walk = new THREE.Mesh(new THREE.BoxGeometry(840, 0.18, 2.8), sidewalkMat);
      walk.position.set(AIRPORT_CENTER.x, Y + 0.06, rz + side);
      rootGroup.add(walk);
    }
    const line = new THREE.Mesh(new THREE.BoxGeometry(830, 0.16, 0.3), yellowMarkingMat);
    line.position.set(AIRPORT_CENTER.x, Y + 0.05, rz);
    rootGroup.add(line);
  }
  for (const rx of AIRPORT_LANDSIDE_ROADS.nsXs) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(16, 0.14, 152), landsideRoadMat);
    road.position.set(rx, Y + 0.04, -2276);
    rootGroup.add(road);
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 146), yellowMarkingMat);
    line.position.set(rx, Y + 0.05, -2276);
    rootGroup.add(line);
  }

  // ============================================================================
  // 3. 15 ENTERABLE AIRPORT TERMINALS & FACILITIES + FLIGHT INFO BOARDS
  // ============================================================================
  const flightBoardTex = createFlightBoardTexture();
  texturesToDispose.push(flightBoardTex);
  const flightBoardMat = new THREE.MeshBasicMaterial({ map: flightBoardTex });

  const addAirportRoof = (b: AirportBuildingSpec, grp: THREE.Group) => {
    const roofMat = new THREE.MeshStandardMaterial({ color: b.roofColor, roughness: 0.6 });
    const accentMat = new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.45 });
    if (b.roofStyle === 'curved_terminal') {
      // Sweeping cantilevered steel-and-glass terminal wing roof
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(b.width + 6, 0.9, b.depth + 6), roofMat);
      canopy.position.y = b.height + 0.45;
      const arch = new THREE.Mesh(
        new THREE.CylinderGeometry(b.depth * 0.48, b.depth * 0.48, b.width + 2, 16, 1, false, 0, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.4 })
      );
      arch.rotation.z = Math.PI * 0.5;
      arch.scale.set(1, 0.22, 1);
      arch.position.y = b.height + 0.9;
      grp.add(canopy, arch);
    } else if (b.roofStyle === 'atc_tower') {
      // Tall 54m Air Traffic Control spire rising above the 2F base building!
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(4.4, 6.2, 34, 14),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 })
      );
      shaft.position.y = b.height + 17;
      const cab = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 6.4, 6.2, 12), glassMat);
      cab.position.y = b.height + 36.8;
      const cabRoof = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.2, 1.2, 12), roofMat);
      cabRoof.position.y = b.height + 40.4;
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 8.5, 6), steelMat);
      mast.position.y = b.height + 45.0;
      grp.add(shaft, cab, cabRoof, mast);
    } else if (b.roofStyle === 'arch_hangar') {
      const vault = new THREE.Mesh(
        new THREE.CylinderGeometry(b.width * 0.5, b.width * 0.5, b.depth, 16, 1, false, 0, Math.PI),
        roofMat
      );
      vault.rotation.x = Math.PI * 0.5;
      vault.rotation.z = Math.PI * 0.5;
      vault.scale.set(1, 0.34, 1);
      vault.position.y = b.height;
      grp.add(vault);
    } else {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(b.width + 1.0, 0.7, b.depth + 1.0), roofMat);
      cap.position.y = b.height + 0.35;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(b.width + 1.2, 0.3, b.depth + 1.2), accentMat);
      trim.position.y = b.height + 0.85;
      grp.add(cap, trim);
    }
  };

  for (const b of AIRPORT_LANDMARK_BUILDINGS) {
    const grp = new THREE.Group();
    grp.position.set(b.x, Y, b.z);

    const tex = createTerminalGlassTexture(b.facadeColor, b.accentColor);
    texturesToDispose.push(tex);
    const wallMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.2 });
    const accentMat = new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.45 });

    const wallT = 0.75;
    const doorW = 4.6;
    const doorH = 3.5;
    const doorNorth = b.walkInDoor?.facing === 'north';

    const floorSlab = new THREE.Mesh(new THREE.BoxGeometry(b.width - 0.5, 0.24, b.depth - 0.5), interiorFloorMat);
    floorSlab.position.y = 0.12;
    grp.add(floorSlab);

    if (b.floors >= 2) {
      const upperFloor = new THREE.Mesh(new THREE.BoxGeometry(b.width - 1.4, 0.28, b.depth - 1.4), interiorFloorMat);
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
    const lintelH = Math.max(1.0, b.height - doorH);
    const dTop = new THREE.Mesh(new THREE.BoxGeometry(doorW, lintelH, wallT), wallMat);
    dTop.position.set(0, doorH + lintelH * 0.5, doorWallZ);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(doorW + 5.0, 0.42, 3.4), accentMat);
    canopy.position.set(0, doorH + 0.42, doorNorth ? -b.depth * 0.5 - 1.6 : b.depth * 0.5 + 1.6);
    grp.add(leftWall, rightWall, solidWall, dLeft, dRight, dTop, canopy);

    // Glass automatic sliding/hinged airport entrance door
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-doorW * 0.5 + 0.1, 0, doorNorth ? -b.depth * 0.5 + 0.3 : b.depth * 0.5 - 0.3);
    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.2, doorH - 0.1, 0.16), glassMat);
    doorLeaf.position.set((doorW - 0.2) * 0.5, doorH * 0.5, 0);
    doorPivot.add(doorLeaf);
    grp.add(doorPivot);
    hingeDoorMeshes.set(`door_${b.id}`, {
      pivot: doorPivot,
      closedAngle: 0,
      openAngle: doorNorth ? Math.PI * 0.52 : -Math.PI * 0.52,
      isOpen: false,
    });

    // Interior check-in counters, passenger lounge seating & live flight info display boards
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(18, b.width * 0.38), 1.15, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
    );
    counter.position.set(0, 0.65, doorNorth ? b.depth * 0.12 : -b.depth * 0.12);
    grp.add(counter);

    if (b.id === 'bldg_ap_intl_terminal' || b.id === 'bldg_ap_domestic_terminal') {
      const board = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 3.6), flightBoardMat);
      board.position.set(0, 3.0, doorNorth ? b.depth * 0.14 : -b.depth * 0.14 + 0.95);
      grp.add(board);
      // Passenger waiting bench rows
      for (const sx of [-16, 16]) {
        const seatRow = new THREE.Mesh(new THREE.BoxGeometry(9, 0.6, 1.4), steelMat);
        seatRow.position.set(sx, 0.45, 0);
        grp.add(seatRow);
      }
    }

    addAirportRoof(b, grp);
    rootGroup.add(grp);
  }

  // ============================================================================
  // 4. 23 AVIATION ACCENT STRUCTURES (JETWAYS, FUEL TANKS, RADAR DOME, HANGARS)
  // ============================================================================
  let radarSpinner: THREE.Group | null = null;
  for (const b of ALL_AIRPORT_BUILDINGS) {
    if (b.enterable) continue;
    const grp = new THREE.Group();
    grp.position.set(b.x, Y, b.z);

    if (b.roofStyle === 'fuel_tank') {
      if (b.id === 'bldg_ap_radar_dome') {
        const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.4, 11, 12), steelMat);
        pedestal.position.y = 5.5;
        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(4.8, 16, 12),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
        );
        sphere.position.y = 14.2;
        radarSpinner = new THREE.Group();
        radarSpinner.position.y = 19.6;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.6, 0.5), steelMat);
        radarSpinner.add(bar);
        grp.add(pedestal, sphere, radarSpinner);
      } else {
        const tank = new THREE.Mesh(
          new THREE.CylinderGeometry(b.width * 0.46, b.width * 0.46, b.height, 16),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
        );
        tank.position.y = b.height * 0.5;
        const hazardStripe = new THREE.Mesh(
          new THREE.CylinderGeometry(b.width * 0.47, b.width * 0.47, 1.2, 16),
          new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.5 })
        );
        hazardStripe.position.y = b.height * 0.72;
        grp.add(tank, hazardStripe);
      }
    } else if (b.roofStyle === 'jetway') {
      // Elevated glass boarding tunnel supported on dual steel columns
      const tunnel = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.2, b.depth), glassMat);
      tunnel.position.y = 4.6;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.32, b.depth), steelMat);
      roof.position.y = 6.3;
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 3.2, 8), steelMat);
      pillar.position.set(0, 1.6, -b.depth * 0.3);
      grp.add(tunnel, roof, pillar);
    } else {
      const tex = createTerminalGlassTexture(b.facadeColor, b.accentColor);
      texturesToDispose.push(tex);
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(b.width, b.height, b.depth),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 })
      );
      body.position.y = b.height * 0.5;
      grp.add(body);
      addAirportRoof(b, grp);
    }

    rootGroup.add(grp);
  }

  // ============================================================================
  // 5. DETAILED AIRCRAFT FLEET (8 PARKED + 2 ANIMATED TAXIING / FLIGHT AIRCRAFT)
  // ============================================================================
  const parkedSpecs: Array<{
    x: number;
    z: number;
    rotY: number;
    variant: 'widebody' | 'narrowbody' | 'regional' | 'cargo';
    livery: number;
    accent: number;
  }> = [
    // 4 Wide-Body International Jets at Gates A1–A4 (noses docked cleanly at jetways!)
    { x: -17546, z: -2482, rotY: 0, variant: 'widebody', livery: 0xf8fafc, accent: 0x0284c7 },
    { x: -17522, z: -2482, rotY: 0, variant: 'widebody', livery: 0xf1f5f9, accent: 0x0f766e },
    { x: -17498, z: -2482, rotY: 0, variant: 'widebody', livery: 0xf8fafc, accent: 0x4f46e5 },
    { x: -17474, z: -2482, rotY: 0, variant: 'widebody', livery: 0xe2e8f0, accent: 0xdc2626 },
    // 2 Domestic Jets at Gates B1–B2
    { x: -17314, z: -2478, rotY: 0, variant: 'narrowbody', livery: 0xf8fafc, accent: 0x0ea5e9 },
    { x: -17266, z: -2478, rotY: 0, variant: 'narrowbody', livery: 0xfefce8, accent: 0xd97706 },
    // 1 Regional Executive Jet at Horizon FBO Apron
    { x: -17218, z: -2478, rotY: 0.25, variant: 'regional', livery: 0xf8fafc, accent: 0x7c3aed },
    // 1 Heavy Cargo Freighter at Air Cargo Apron
    { x: -17092, z: -2514, rotY: Math.PI * 0.5, variant: 'cargo', livery: 0xfef3c7, accent: 0xf59e0b },
  ];
  for (const p of parkedSpecs) {
    const plane = buildDetailedAircraftMesh(p.variant, p.livery, p.accent);
    plane.position.set(p.x, Y, p.z);
    plane.rotation.y = p.rotY;
    rootGroup.add(plane);
  }

  // Animated Taxiing Airliner cruising along Parallel Taxiway Alpha
  const taxiingJet = buildDetailedAircraftMesh('narrowbody', 0xf8fafc, 0x0284c7);
  taxiingJet.position.set(-17650, Y, -2566);
  taxiingJet.rotation.y = Math.PI * 0.5;
  rootGroup.add(taxiingJet);

  // Animated Landing / Takeoff International Jet flying low circuit over Runway 09L/27R
  const activeRunwayJet = buildDetailedAircraftMesh('widebody', 0xf8fafc, 0x0ea5e9);
  activeRunwayJet.position.set(-17400, Y + 18, -2636);
  activeRunwayJet.rotation.y = Math.PI * 0.5;
  rootGroup.add(activeRunwayJet);

  // Animated Apron Ground Support Baggage Tug
  const gseTug = new THREE.Group();
  const tugCab = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.5, 3.6),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 })
  );
  tugCab.position.y = 0.85;
  const cart1 = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 1.2, 3.0),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 })
  );
  cart1.position.set(0, 0.7, -4.0);
  const cart2 = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 1.2, 3.0),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.6 })
  );
  cart2.position.set(0, 0.7, -7.6);
  gseTug.add(tugCab, cart1, cart2);
  gseTug.rotation.y = Math.PI * 0.5;
  gseTug.position.set(-17420, Y, -2446);
  rootGroup.add(gseTug);

  // ============================================================================
  // 6. 4 ROUTE 1001 OPEN GLASS AIRPORT EXPRESS SHUTTLE SHELTERS + PERIMETER TREES
  // ============================================================================
  for (const stop of AIRPORT_BUS_STOPS) {
    const sh = new THREE.Group();
    sh.position.set(stop.pos.x - 2.8, Y, stop.pos.z - 2.2);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.28, 2.5), steelMat);
    roof.position.y = 3.1;
    for (const px of [-2.2, 2.2]) {
      for (const pz of [-0.95, 0.95]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.05, 8), steelMat);
        post.position.set(px, 1.52, pz);
        sh.add(post);
      }
    }
    const glassBack = new THREE.Mesh(new THREE.BoxGeometry(4.3, 2.1, 0.08), shelterGlassMat);
    glassBack.position.set(0, 1.55, -0.95);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 0.55), steelMat);
    bench.position.set(0, 0.55, -0.45);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.45, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x38bdf8, emissiveIntensity: 0.55 })
    );
    sign.position.set(0, 2.75, 1.2);
    sh.add(roof, glassBack, bench, sign);
    rootGroup.add(sh);
  }

  // Landscaped Landside Ornamental Trees framing the Departures Plaza & Hotel
  const treeCoords: [number, number][] = [];
  for (let i = 0; i < 38; i++) {
    const tx = -17800 + i * 21.5;
    if (AIRPORT_LANDSIDE_ROADS.nsXs.some((rx) => Math.abs(tx - rx) < 16)) continue;
    treeCoords.push([tx, -2314]);
    treeCoords.push([tx, -2200]);
  }
  if (treeCoords.length > 0) {
    const trMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.22, 0.34, 3.2, 6),
      new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.88 }),
      treeCoords.length
    );
    const crMesh = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(2.2, 1),
      new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.86 }),
      treeCoords.length
    );
    treeCoords.forEach(([tx, tz], idx) => {
      dummy.position.set(tx, Y + 1.6, tz);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, idx * 0.5, 0);
      dummy.updateMatrix();
      trMesh.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(tx, Y + 4.0, tz);
      dummy.updateMatrix();
      crMesh.setMatrixAt(idx, dummy.matrix);
    });
    trMesh.instanceMatrix.needsUpdate = true;
    crMesh.instanceMatrix.needsUpdate = true;
    rootGroup.add(trMesh, crMesh);
  }

  const update = (timeSec: number, dt: number) => {
    if (radarSpinner) {
      radarSpinner.rotation.y += dt * 1.4;
    }

    // Taxiing jet cruising smoothly east-west on Parallel Taxiway Alpha
    const taxiT = (Math.sin(timeSec * 0.055) + 1) * 0.5;
    taxiingJet.position.x = -17760 + taxiT * 680;
    taxiingJet.rotation.y = Math.cos(timeSec * 0.055) >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;

    // Active wide-body jet performing smooth takeoff roll & climb over Runway 09L/27R
    const cycle = (timeSec * 0.06) % 1;
    const rx = -17820 + cycle * 960;
    const climbY = cycle > 0.55 ? Math.pow((cycle - 0.55) / 0.45, 1.7) * 58 : 0;
    const pitch = cycle > 0.52 ? -0.18 * Math.min(1, (cycle - 0.52) / 0.14) : 0;
    activeRunwayJet.position.set(rx, Y + climbY, -2636);
    activeRunwayJet.rotation.set(0, Math.PI * 0.5, 0);
    activeRunwayJet.rotation.z = -pitch;

    // Ground support baggage tug looping along the terminal service lane
    const tugT = (Math.sin(timeSec * 0.11) + 1) * 0.5;
    gseTug.position.x = -17565 + tugT * 340;
    gseTug.rotation.y = Math.cos(timeSec * 0.11) >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;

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
