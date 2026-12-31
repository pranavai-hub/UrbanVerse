import * as THREE from 'three';

/**
 * Stage 2 Ground & Road Detail System:
 *  - Defines the canonical 10 m road grid coordinates (-80, -40, 0, 40, 80 m)
 *  - Synthesizes procedural PBR textures for cast-iron manhole covers, slotted
 *    storm drains, weathered painted turn arrows, and dark tar asphalt repair patches
 *  - Builds all road markings and hardware using InstancedMesh (minimal draw calls)
 */

export const STAGE2_ROAD_WIDTH_M = 10;
export const STAGE2_GRID_COORDS = [-80, -40, 0, 40, 80] as const;

export interface RoadMarkPlacement {
  x: number;
  z: number;
  width: number;
  length: number;
  rotY: number;
}

export interface ManholePlacement {
  x: number;
  z: number;
  radius: number;
  rotY: number;
}

export interface Stage2RoadDetailLayout {
  dashedLines: RoadMarkPlacement[];
  stopLines: RoadMarkPlacement[];
  turnArrows: RoadMarkPlacement[];
  manholes: ManholePlacement[];
  stormDrains: RoadMarkPlacement[];
  repairPatches: RoadMarkPlacement[];
}

function createSeededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Pure deterministic placement generator for all Stage 2 road markings and street hardware.
 */
export function generateStage2RoadDetails(seed = 202602): Stage2RoadDetailLayout {
  const rand = createSeededRand(seed);
  const dashedLines: RoadMarkPlacement[] = [];
  const stopLines: RoadMarkPlacement[] = [];
  const turnArrows: RoadMarkPlacement[] = [];
  const manholes: ManholePlacement[] = [];
  const stormDrains: RoadMarkPlacement[] = [];
  const repairPatches: RoadMarkPlacement[] = [];

  // 1. Dashed lane dividers along Ocean Drive (X = 0) between intersections (avoid zebra zones)
  const laneOffsetsNS = [-4.0, 4.0];
  for (let z = -128; z <= 156; z += 7.5) {
    let insideIntersection = false;
    for (const iz of STAGE2_GRID_COORDS) {
      if (Math.abs(z - iz) < 11.2) {
        insideIntersection = true;
        break;
      }
    }
    if (Math.abs(z - 120) < 11.2 || Math.abs(z - 152) < 9.5) insideIntersection = true;
    if (insideIntersection) continue;
    for (const lx of laneOffsetsNS) {
      dashedLines.push({ x: lx, z, width: 0.16, length: 3.1, rotY: 0 });
    }
  }

  // 2. Dashed lane dividers along all 5 East-West grid boulevards (-80, -40, 0, 40, 80)
  for (const cz of STAGE2_GRID_COORDS) {
    for (let x = -88; x <= 44; x += 7.5) {
      if (Math.abs(x) < 12.2 || Math.abs(x + 60) < 10.2) continue;
      dashedLines.push({ x, z: cz, width: 0.18, length: 3.2, rotY: Math.PI / 2 });
    }
  }

  // 3. Stop lines & painted turn arrows at every Stage 2 Ocean Drive intersection (-80, -40, 0, 40, 80)
  for (const iz of STAGE2_GRID_COORDS) {
    // Northbound approach (+Z side, right-hand lane X > 0) & Southbound approach (-Z side, X < 0)
    stopLines.push({ x: 4.0, z: iz + 11.2, width: 5.8, length: 0.52, rotY: 0 });
    stopLines.push({ x: -4.0, z: iz - 11.2, width: 5.8, length: 0.52, rotY: 0 });
    // East-West approach stop bars flanking Ocean Drive intersection
    stopLines.push({ x: 11.8, z: iz - 3.6, width: 5.4, length: 0.5, rotY: Math.PI / 2 });
    stopLines.push({ x: -11.8, z: iz + 3.6, width: 5.4, length: 0.5, rotY: Math.PI / 2 });

    // Painted turn/straight arrows behind stop lines on Ocean Drive
    turnArrows.push({ x: 2.35, z: iz + 15.8, width: 1.15, length: 2.9, rotY: 0 });
    turnArrows.push({ x: 5.65, z: iz + 15.8, width: 1.15, length: 2.9, rotY: 0 });
    turnArrows.push({ x: -2.35, z: iz - 15.8, width: 1.15, length: 2.9, rotY: Math.PI });
    turnArrows.push({ x: -5.65, z: iz - 15.8, width: 1.15, length: 2.9, rotY: Math.PI });
  }

  // Additional clear-lane showcase arrows south of the main intersection (away from crosswalks)
  turnArrows.push({ x: -3.8, z: 16.0, width: 1.15, length: 2.9, rotY: Math.PI });
  turnArrows.push({ x: 3.8, z: 19.6, width: 1.15, length: 2.9, rotY: 0 });

  // 4. Cast-iron manhole covers along Ocean Drive & cross boulevards
  const fixedManholes: [number, number, number][] = [
    [-1.4, 9.2, 0.44],
    [1.2, -16.5, 0.44],
    [-2.4, -27.0, 0.42],
    [0.8, 22.5, 0.44],
    [-1.6, 56.0, 0.44],
    [1.9, -58.0, 0.42],
    [-0.9, -92.0, 0.44],
    [1.5, 96.0, 0.42],
  ];
  for (const [mx, mz, r] of fixedManholes) {
    manholes.push({ x: mx, z: mz, radius: r, rotY: rand() * Math.PI * 2 });
  }
  for (const cz of STAGE2_GRID_COORDS) {
    for (const mx of [-32, -18, 18, 28, -52]) {
      manholes.push({
        x: mx + (rand() - 0.5) * 1.4,
        z: cz + (rand() - 0.5) * 2.2,
        radius: 0.42,
        rotY: rand() * Math.PI * 2,
      });
    }
  }

  // 5. Curbside slotted storm drain grates along both curbs of Ocean Drive & intersections
  for (const z of [-100, -68, -52, -28, -12, 12, 28, 52, 68, 92, 108, 132]) {
    stormDrains.push({ x: -7.15, z, width: 0.72, length: 1.35, rotY: 0 });
    stormDrains.push({ x: 7.15, z, width: 0.72, length: 1.35, rotY: 0 });
  }
  for (const iz of STAGE2_GRID_COORDS) {
    stormDrains.push({ x: -7.2, z: iz - 10.2, width: 0.72, length: 1.35, rotY: 0 });
    stormDrains.push({ x: 7.2, z: iz + 10.2, width: 0.72, length: 1.35, rotY: 0 });
  }

  // 6. Darker asphalt repair patches breaking up uniform street spans
  const fixedPatches: [number, number, number, number, number][] = [
    [-4.1, 4.4, 2.3, 3.6, 0.06],
    [1.6, 1.8, 1.9, 2.8, -0.05],
    [-2.2, -11.5, 2.6, 4.2, 0.03],
    [4.4, -19.2, 2.1, 3.1, -0.08],
    [-3.8, -32.4, 2.8, 3.5, 0.04],
  ];
  for (const [px, pz, pw, pl, ry] of fixedPatches) {
    repairPatches.push({ x: px, z: pz, width: pw, length: pl, rotY: ry });
  }
  for (let i = 0; i < 28; i++) {
    const onCross = i % 3 === 0;
    if (onCross) {
      const cz = STAGE2_GRID_COORDS[i % STAGE2_GRID_COORDS.length];
      repairPatches.push({
        x: -76 + rand() * 114,
        z: cz + (rand() - 0.5) * 6.4,
        width: 1.8 + rand() * 2.2,
        length: 2.2 + rand() * 3.0,
        rotY: Math.PI / 2 + (rand() - 0.5) * 0.14,
      });
    } else {
      repairPatches.push({
        x: (rand() - 0.5) * 11.2,
        z: -115 + rand() * 255,
        width: 1.7 + rand() * 2.4,
        length: 2.4 + rand() * 3.8,
        rotY: (rand() - 0.5) * 0.12,
      });
    }
  }

  return { dashedLines, stopLines, turnArrows, manholes, stormDrains, repairPatches };
}

/**
 * Pure RGBA procedural ribbed cast-iron manhole cover texture (albedo + normal).
 */
export function buildManholeRgba(size = 96): { albedo: Uint8Array; normal: Uint8Array } {
  const albedo = new Uint8Array(size * size * 4);
  const heights = new Float32Array(size * size);
  const half = (size - 1) * 0.5;

  for (let y = 0; y < size; y++) {
    const ny = (y - half) / half;
    for (let x = 0; x < size; x++) {
      const nx = (x - half) / half;
      const r = Math.hypot(nx, ny);
      const idx = (y * size + x) * 4;
      if (r > 0.98) {
        albedo[idx] = 0;
        albedo[idx + 1] = 0;
        albedo[idx + 2] = 0;
        albedo[idx + 3] = 0;
        heights[y * size + x] = 0.2;
        continue;
      }

      const outerRim = r > 0.85 && r <= 0.96 ? 0.82 : 0.45;
      const concentric = Math.sin(r * Math.PI * 10) > 0.35 ? 0.16 : -0.05;
      const angle = Math.atan2(ny, nx);
      const spokes = r > 0.24 && r < 0.82 && Math.sin(angle * 8) > 0.55 ? 0.12 : 0;
      const keySlot = Math.abs(ny) < 0.06 && Math.abs(Math.abs(nx) - 0.52) < 0.12;
      const h = keySlot ? 0.08 : Math.min(1, outerRim + concentric * 0.55 + spokes);
      heights[y * size + x] = h;

      const rustMix = ((Math.sin(x * 0.37) * Math.cos(y * 0.29)) * 0.5 + 0.5) * 0.22;
      const base = keySlot ? 14 : Math.round(52 + h * 44);
      albedo[idx] = Math.min(255, Math.round(base + rustMix * 38));
      albedo[idx + 1] = Math.min(255, Math.round(base + rustMix * 16));
      albedo[idx + 2] = Math.min(255, Math.round(base + 4));
      albedo[idx + 3] = 255;
    }
  }

  const normal = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(size - 1, y + 1);
    for (let x = 0; x < size; x++) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(size - 1, x + 1);
      const dx = (heights[y * size + xm] - heights[y * size + xp]) * 3.4;
      const dy = (heights[ym * size + x] - heights[yp * size + x]) * 3.4;
      const inv = 1 / Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      normal[i] = Math.round((dx * inv * 0.5 + 0.5) * 255);
      normal[i + 1] = Math.round((dy * inv * 0.5 + 0.5) * 255);
      normal[i + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      normal[i + 3] = 255;
    }
  }
  return { albedo, normal };
}

/**
 * Pure RGBA slotted curbside storm drain grate texture.
 */
export function buildStormDrainRgba(w = 64, h = 96): Uint8Array {
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const v = y / (h - 1);
    for (let x = 0; x < w; x++) {
      const u = x / (w - 1);
      const i = (y * w + x) * 4;
      const isFrame = u < 0.1 || u > 0.9 || v < 0.08 || v > 0.92;
      const isCrossBar = Math.abs(v - 0.5) < 0.04;
      const slotWave = Math.sin(u * Math.PI * 10);
      const isOpenSlot = !isFrame && !isCrossBar && slotWave > -0.18;

      if (isOpenSlot) {
        data[i] = 10;
        data[i + 1] = 12;
        data[i + 2] = 15;
        data[i + 3] = 255;
      } else {
        const shade = isFrame ? 74 : 58;
        data[i] = shade + 6;
        data[i + 1] = shade + 2;
        data[i + 2] = shade;
        data[i + 3] = 255;
      }
    }
  }
  return data;
}

/**
 * Pure RGBA painted road lane arrow (straight ahead along +V).
 */
export function buildTurnArrowRgba(w = 64, h = 128): Uint8Array {
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const v = y / (h - 1); // 0 tail, 1 tip
    for (let x = 0; x < w; x++) {
      const u = (x / (w - 1)) * 2 - 1;
      const i = (y * w + x) * 4;

      const inShaft = v >= 0.08 && v <= 0.62 && Math.abs(u) <= 0.18;
      const headWidth = v >= 0.56 && v <= 0.94 ? (1 - (v - 0.56) / 0.38) * 0.72 : -1;
      const inHead = headWidth > 0 && Math.abs(u) <= headWidth;

      if (inShaft || inHead) {
        const wear = ((Math.sin(x * 1.3 + y * 0.7) * 0.5 + 0.5) * 0.22);
        data[i] = 224;
        data[i + 1] = 228;
        data[i + 2] = 232;
        data[i + 3] = Math.round((0.86 - wear) * 255);
      } else {
        data[i] = 224;
        data[i + 1] = 228;
        data[i + 2] = 232;
        data[i + 3] = 0;
      }
    }
  }
  return data;
}

/**
 * Pure RGBA dark cold-patch asphalt repair slab with feathered organic tar borders.
 */
export function buildRepairPatchRgba(size = 96): Uint8Array {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ny = (y / (size - 1)) * 2 - 1;
    for (let x = 0; x < size; x++) {
      const nx = (x / (size - 1)) * 2 - 1;
      const i = (y * size + x) * 4;
      const maxAbs = Math.max(Math.abs(nx), Math.abs(ny));
      const wobble = Math.sin(nx * 5.2 + ny * 3.1) * 0.06 + Math.cos(nx * 9.0 - ny * 7.4) * 0.03;
      const edge = maxAbs + wobble;
      if (maxAbs >= 0.97 || edge > 0.89) {
        data[i + 3] = 0;
        continue;
      }
      const alpha = edge > 0.75 ? (0.89 - edge) / 0.14 : 1;
      const grit = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
      const seamDark = edge > 0.71 && edge <= 0.81 ? -8 : 0;
      const tone = Math.max(18, Math.min(54, Math.round(32 + Math.abs(grit) * 14 + seamDark)));
      data[i] = tone;
      data[i + 1] = tone + 1;
      data[i + 2] = tone + 3;
      data[i + 3] = Math.round(Math.max(0, Math.min(1, alpha)) * 228);
    }
  }
  return data;
}

function makeDataTex(
  data: Uint8Array,
  w: number,
  h: number,
  srgb: boolean,
  aniso: number
): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = Math.min(8, Math.max(1, aniso));
  tex.needsUpdate = true;
  return tex;
}

/**
 * Mounts all Stage 2 instanced road markings, manhole covers, storm drains & repair patches.
 */
export function buildStage2RoadDetails(
  worldGroup: THREE.Group,
  maxAnisotropy = 4
): {
  group: THREE.Group;
  layout: Stage2RoadDetailLayout;
  drawCallsAdded: number;
} {
  const layout = generateStage2RoadDetails();
  const group = new THREE.Group();
  group.name = 'stage2_road_details';
  const dummy = new THREE.Object3D();

  // 1. Dashed white lane lines
  const dashGeo = new THREE.PlaneGeometry(1, 1);
  dashGeo.rotateX(-Math.PI / 2);
  const paintMat = new THREE.MeshStandardMaterial({
    color: 0xe5e7eb,
    roughness: 0.72,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const dashInst = new THREE.InstancedMesh(dashGeo, paintMat, layout.dashedLines.length);
  layout.dashedLines.forEach((p, idx) => {
    dummy.position.set(p.x, 0.032, p.z);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.set(p.width, 1, p.length);
    dummy.updateMatrix();
    dashInst.setMatrixAt(idx, dummy.matrix);
  });
  dashInst.instanceMatrix.needsUpdate = true;
  dashInst.computeBoundingSphere();
  group.add(dashInst);

  // 2. Solid white stop lines
  const stopInst = new THREE.InstancedMesh(dashGeo, paintMat, layout.stopLines.length);
  layout.stopLines.forEach((p, idx) => {
    dummy.position.set(p.x, 0.033, p.z);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.set(p.width, 1, p.length);
    dummy.updateMatrix();
    stopInst.setMatrixAt(idx, dummy.matrix);
  });
  stopInst.instanceMatrix.needsUpdate = true;
  stopInst.computeBoundingSphere();
  group.add(stopInst);

  // 3. Weathered painted turn arrows
  const arrowTex = makeDataTex(buildTurnArrowRgba(64, 128), 64, 128, true, maxAnisotropy);
  const arrowMat = new THREE.MeshStandardMaterial({
    map: arrowTex,
    transparent: true,
    roughness: 0.74,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const arrowInst = new THREE.InstancedMesh(dashGeo, arrowMat, layout.turnArrows.length);
  layout.turnArrows.forEach((p, idx) => {
    dummy.position.set(p.x, 0.034, p.z);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.set(p.width, 1, p.length);
    dummy.updateMatrix();
    arrowInst.setMatrixAt(idx, dummy.matrix);
  });
  arrowInst.instanceMatrix.needsUpdate = true;
  arrowInst.computeBoundingSphere();
  group.add(arrowInst);

  // 4. Cast-iron ribbed manhole covers with normal map
  const manholeMaps = buildManholeRgba(96);
  const manholeAlbedo = makeDataTex(manholeMaps.albedo, 96, 96, true, maxAnisotropy);
  const manholeNormal = makeDataTex(manholeMaps.normal, 96, 96, false, maxAnisotropy);
  const manholeGeo = new THREE.CircleGeometry(1, 20);
  manholeGeo.rotateX(-Math.PI / 2);
  const manholeMat = new THREE.MeshStandardMaterial({
    map: manholeAlbedo,
    normalMap: manholeNormal,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughness: 0.56,
    metalness: 0.62,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const manholeInst = new THREE.InstancedMesh(manholeGeo, manholeMat, layout.manholes.length);
  layout.manholes.forEach((m, idx) => {
    dummy.position.set(m.x, 0.035, m.z);
    dummy.rotation.set(0, m.rotY, 0);
    dummy.scale.set(m.radius, 1, m.radius);
    dummy.updateMatrix();
    manholeInst.setMatrixAt(idx, dummy.matrix);
  });
  manholeInst.instanceMatrix.needsUpdate = true;
  manholeInst.computeBoundingSphere();
  group.add(manholeInst);

  // 5. Curbside slotted storm drain grates
  const drainTex = makeDataTex(buildStormDrainRgba(64, 96), 64, 96, true, maxAnisotropy);
  const drainMat = new THREE.MeshStandardMaterial({
    map: drainTex,
    roughness: 0.52,
    metalness: 0.68,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const drainInst = new THREE.InstancedMesh(dashGeo, drainMat, layout.stormDrains.length);
  layout.stormDrains.forEach((p, idx) => {
    dummy.position.set(p.x, 0.035, p.z);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.set(p.width, 1, p.length);
    dummy.updateMatrix();
    drainInst.setMatrixAt(idx, dummy.matrix);
  });
  drainInst.instanceMatrix.needsUpdate = true;
  drainInst.computeBoundingSphere();
  group.add(drainInst);

  // 6. Darker cold-patch asphalt repair patches
  const patchTex = makeDataTex(buildRepairPatchRgba(96), 96, 96, true, maxAnisotropy);
  const patchMat = new THREE.MeshStandardMaterial({
    map: patchTex,
    transparent: true,
    roughness: 0.54,
    metalness: 0.08,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const patchInst = new THREE.InstancedMesh(dashGeo, patchMat, layout.repairPatches.length);
  layout.repairPatches.forEach((p, idx) => {
    dummy.position.set(p.x, 0.025, p.z);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.set(p.width, 1, p.length);
    dummy.updateMatrix();
    patchInst.setMatrixAt(idx, dummy.matrix);
  });
  patchInst.instanceMatrix.needsUpdate = true;
  patchInst.computeBoundingSphere();
  group.add(patchInst);

  worldGroup.add(group);
  return { group, layout, drawCallsAdded: 6 };
}
