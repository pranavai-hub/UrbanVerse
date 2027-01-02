import * as THREE from 'three';

export const WINDOW_GLASS_CONSTANTS = {
  colorHex: 0xa9c9d2,
  roughness: 0.05,
  metalness: 0.25,
  envMapIntensity: 1.1,
  maxNormalTiltDeg: 0.3,
  litInteriorRatio: 0.2, // 1 window in 5 shows curtains & warm lamps
  opacity: 0.72,
  recessDepthM: 0.11,
} as const;

export interface WindowPanelTiltResult {
  nx: number;
  ny: number;
  nz: number;
  tiltAngleDeg: number;
  azimuthRad: number;
}

export interface TowerWindowGridOptions {
  towerWidthM: number;
  towerHeightM: number;
  towerDepthM: number;
  towerOffsets: ReadonlyArray<{ x: number; y: number; z: number }>;
  columns?: number;
  rows?: number;
  mullionFracX?: number;
  spandrelFracY?: number;
  maxTiltDeg?: number;
  litRatio?: number;
  seed?: number;
}

export interface TowerWindowSystem {
  glassMesh: THREE.Mesh;
  interiorMesh: THREE.Mesh;
  totalPanels: number;
  litCurtainLampPanels: number;
  maxAppliedTiltDeg: number;
  dispose: () => void;
}

/** Deterministic PRNG for repeatable window tilts & curtain/lamp distribution. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Tilts a unit panel normal by a random angle in [0, maxTiltDeg] (default 0.3°)
 * around a random tangent direction so neighbouring glass panels break sky reflections.
 */
export function computeTiltedPanelNormal(
  baseNormal: { x: number; y: number; z: number },
  uAngle: number,
  uAzimuth: number,
  maxTiltDeg: number = WINDOW_GLASS_CONSTANTS.maxNormalTiltDeg
): WindowPanelTiltResult {
  const bLen = Math.hypot(baseNormal.x, baseNormal.y, baseNormal.z) || 1;
  const bx = baseNormal.x / bLen;
  const by = baseNormal.y / bLen;
  const bz = baseNormal.z / bLen;

  // Orthonormal tangent basis perpendicular to baseNormal
  const refX = Math.abs(by) < 0.9 ? 0 : 1;
  const refY = Math.abs(by) < 0.9 ? 1 : 0;
  const refZ = 0;

  let tx = refY * bz - refZ * by;
  let ty = refZ * bx - refX * bz;
  let tz = refX * by - refY * bx;
  const tLen = Math.hypot(tx, ty, tz) || 1;
  tx /= tLen;
  ty /= tLen;
  tz /= tLen;

  // Bitangent = base x tangent
  const rx = by * tz - bz * ty;
  const ry = bz * tx - bx * tz;
  const rz = bx * ty - by * tx;

  const tiltAngleDeg = Math.max(0, Math.min(maxTiltDeg, uAngle * maxTiltDeg));
  const theta = (tiltAngleDeg * Math.PI) / 180;
  const azimuthRad = uAzimuth * Math.PI * 2;

  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const cosA = Math.cos(azimuthRad);
  const sinA = Math.sin(azimuthRad);

  let nx = bx * cosT + (tx * cosA + rx * sinA) * sinT;
  let ny = by * cosT + (ty * cosA + ry * sinA) * sinT;
  let nz = bz * cosT + (tz * cosA + rz * sinA) * sinT;
  const nLen = Math.hypot(nx, ny, nz) || 1;
  nx /= nLen;
  ny /= nLen;
  nz /= nLen;

  return { nx, ny, nz, tiltAngleDeg, azimuthRad };
}

/**
 * Returns true for ~1 in 5 windows (deterministic scatter with no regular stripe pattern).
 */
export function isWindowLitWithCurtainsAndLamp(
  panelIndex: number,
  litRatio: number = WINDOW_GLASS_CONSTANTS.litInteriorRatio
): boolean {
  const hash = Math.sin(panelIndex * 12.9898 + 78.233) * 43758.5453;
  const frac = hash - Math.floor(hash);
  return frac < litRatio;
}

/**
 * Configures any existing glass MeshStandardMaterial with the single shared sky-reflection spec.
 */
export function configureSharedWindowGlassMaterial(
  mat: THREE.MeshStandardMaterial,
  envMap?: THREE.Texture | null
): THREE.MeshStandardMaterial {
  mat.name = 'SharedReflectiveWindowGlass';
  mat.color.setHex(WINDOW_GLASS_CONSTANTS.colorHex);
  mat.roughness = WINDOW_GLASS_CONSTANTS.roughness;
  mat.metalness = WINDOW_GLASS_CONSTANTS.metalness;
  mat.envMapIntensity = WINDOW_GLASS_CONSTANTS.envMapIntensity;
  mat.transparent = true;
  mat.opacity = WINDOW_GLASS_CONSTANTS.opacity;
  mat.depthWrite = false;
  mat.userData.excludeFromGtao = true;
  if (envMap !== undefined) {
    mat.envMap = envMap;
  }
  mat.needsUpdate = true;
  return mat;
}

/**
 * Creates the single shared glass MeshStandardMaterial reused across all reflective window panels.
 */
export function createSharedWindowGlassMaterial(
  envMap: THREE.Texture | null = null
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial();
  return configureSharedWindowGlassMaterial(mat, envMap);
}

/**
 * Creates a procedural 4x2 interior room backing texture atlas (SRGBColorSpace):
 * - Top row (cells 0..3): dark unlit interior depth variants (for 4 in 5 windows).
 * - Bottom row (cells 4..7): pleated curtains + glowing warm lamps (for 1 in 5 windows).
 */
export function createWindowInteriorAtlasTexture(maxAnisotropy = 8): THREE.CanvasTexture {
  const cols = 4;
  const rows = 2;
  const cw = 128;
  const ch = 128;
  const canvas = document.createElement('canvas');
  canvas.width = cols * cw;
  canvas.height = rows * ch;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Row 0 (top in canvas => v in [0.5, 1.0]): dark architectural interior depth
    const darkBases = [
      ['#0e1720', '#162430'],
      ['#101922', '#1a2733'],
      ['#0c141c', '#15202b'],
      ['#121b24', '#1d2b38'],
    ];
    for (let c = 0; c < cols; c++) {
      const x0 = c * cw;
      const g = ctx.createLinearGradient(x0, 0, x0, ch);
      g.addColorStop(0, darkBases[c][0]);
      g.addColorStop(0.65, darkBases[c][1]);
      g.addColorStop(1, '#091016');
      ctx.fillStyle = g;
      ctx.fillRect(x0, 0, cw, ch);

      // Subtle dark ceiling slat / desk silhouette so unlit panes still have depth
      ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
      ctx.fillRect(x0 + 14, 18, cw - 28, 6);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(x0 + 8, ch - 30, cw - 16, 26);

      // Faint edge curtains on one unlit room for natural variation
      if (c % 2 === 1) {
        ctx.fillStyle = 'rgba(34, 46, 56, 0.55)';
        ctx.fillRect(x0, 0, 18, ch);
        ctx.fillRect(x0 + cw - 18, 0, 18, ch);
      }
    }

    // Row 1 (bottom in canvas => v in [0.0, 0.5]): pleated curtains + warm lamps (1 in 5 windows)
    const lampConfigs = [
      { wallTop: '#3e2c1d', wallBot: '#21160e', lampX: 0.5, lampY: 0.56, glow: '#ffd28a', curtain: '#c8b498' },
      { wallTop: '#473322', wallBot: '#241810', lampX: 0.34, lampY: 0.62, glow: '#ffdfaa', curtain: '#d1c1ab' },
      { wallTop: '#3a291c', wallBot: '#1d140c', lampX: 0.64, lampY: 0.54, glow: '#ffc874', curtain: '#b9a388' },
      { wallTop: '#4f3823', wallBot: '#261a0f', lampX: 0.48, lampY: 0.36, glow: '#ffe2ad', curtain: '#cec0a8' },
    ];

    for (let c = 0; c < cols; c++) {
      const cfg = lampConfigs[c];
      const x0 = c * cw;
      const y0 = ch;

      // Warm interior room wall backdrop
      const bg = ctx.createLinearGradient(x0, y0, x0, y0 + ch);
      bg.addColorStop(0, cfg.wallTop);
      bg.addColorStop(1, cfg.wallBot);
      ctx.fillStyle = bg;
      ctx.fillRect(x0, y0, cw, ch);

      // Warm radial lamp pool illuminating wall behind glass
      const lx = x0 + cfg.lampX * cw;
      const ly = y0 + cfg.lampY * ch;
      const halo = ctx.createRadialGradient(lx, ly, 4, lx, ly, cw * 0.52);
      halo.addColorStop(0.0, 'rgba(255, 244, 214, 0.96)');
      halo.addColorStop(0.24, 'rgba(255, 210, 138, 0.78)');
      halo.addColorStop(0.62, 'rgba(235, 162, 82, 0.28)');
      halo.addColorStop(1.0, 'rgba(120, 72, 28, 0.0)');
      ctx.fillStyle = halo;
      ctx.fillRect(x0, y0, cw, ch);

      // Lamp shade & subtle stand / pendant stem
      ctx.fillStyle = cfg.glow;
      ctx.beginPath();
      ctx.moveTo(lx - 13, ly + 4);
      ctx.lineTo(lx - 8, ly - 10);
      ctx.lineTo(lx + 8, ly - 10);
      ctx.lineTo(lx + 13, ly + 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#241a12';
      if (cfg.lampY < 0.45) {
        // Pendant cord
        ctx.fillRect(lx - 1, y0, 2, ly - y0 - 10);
      } else {
        // Table lamp base
        ctx.fillRect(lx - 2, ly + 4, 4, 20);
        ctx.fillRect(lx - 10, ly + 22, 20, 4);
      }

      // Pleated curtains along left and right window edges
      const curW = 28 + (c % 2) * 8;
      for (const side of ['left', 'right'] as const) {
        const cxStart = side === 'left' ? x0 : x0 + cw - curW;
        const cGrad = ctx.createLinearGradient(cxStart, y0, cxStart + curW, y0);
        if (side === 'left') {
          cGrad.addColorStop(0.0, 'rgba(92, 76, 60, 0.92)');
          cGrad.addColorStop(0.55, cfg.curtain);
          cGrad.addColorStop(1.0, 'rgba(220, 194, 160, 0.78)');
        } else {
          cGrad.addColorStop(0.0, 'rgba(220, 194, 160, 0.78)');
          cGrad.addColorStop(0.45, cfg.curtain);
          cGrad.addColorStop(1.0, 'rgba(92, 76, 60, 0.92)');
        }
        ctx.fillStyle = cGrad;
        ctx.fillRect(cxStart, y0, curW, ch);

        // Soft vertical fabric pleats
        for (let p = 4; p < curW; p += 7) {
          ctx.fillStyle = 'rgba(40, 28, 18, 0.24)';
          ctx.fillRect(cxStart + p, y0, 2, ch);
          ctx.fillStyle = 'rgba(255, 244, 224, 0.16)';
          ctx.fillRect(cxStart + p + 2, y0, 1.5, ch);
        }
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds TWO batched meshes (1 draw call for all reflective glass panes + 1 draw call for
 * all recessed interior curtain/lamp backs) across one or more towers.
 * Every glass panel shares the single provided MeshStandardMaterial and has its vertex normal
 * tilted by a deterministic random angle up to `maxTiltDeg` (0.3°).
 */
export function buildTowerReflectiveWindows(
  sharedGlassMaterial: THREE.MeshStandardMaterial,
  options: TowerWindowGridOptions,
  maxAnisotropy = 8
): TowerWindowSystem {
  const columns = options.columns ?? 4;
  const rows = options.rows ?? 28;
  const mullionFracX = options.mullionFracX ?? 0.16;
  const spandrelFracY = options.spandrelFracY ?? 0.24;
  const maxTiltDeg = options.maxTiltDeg ?? WINDOW_GLASS_CONSTANTS.maxNormalTiltDeg;
  const litRatio = options.litRatio ?? WINDOW_GLASS_CONSTANTS.litInteriorRatio;
  const rng = mulberry32(options.seed ?? 0x4b1d9f33);

  const glassPositions: number[] = [];
  const glassNormals: number[] = [];
  const glassUvs: number[] = [];
  const glassIndices: number[] = [];

  const intPositions: number[] = [];
  const intNormals: number[] = [];
  const intUvs: number[] = [];
  const intIndices: number[] = [];

  const faces: ReadonlyArray<{
    normal: [number, number, number];
    right: [number, number, number];
    spanW: number;
    faceDist: number;
  }> = [
    { normal: [0, 0, 1], right: [1, 0, 0], spanW: options.towerWidthM, faceDist: options.towerDepthM * 0.5 },
    { normal: [0, 0, -1], right: [-1, 0, 0], spanW: options.towerWidthM, faceDist: options.towerDepthM * 0.5 },
    { normal: [1, 0, 0], right: [0, 0, -1], spanW: options.towerDepthM, faceDist: options.towerWidthM * 0.5 },
    { normal: [-1, 0, 0], right: [0, 0, 1], spanW: options.towerDepthM, faceDist: options.towerWidthM * 0.5 },
  ];

  let totalPanels = 0;
  let litCurtainLampPanels = 0;
  let maxAppliedTiltDeg = 0;

  const pushQuad = (
    positions: number[],
    normals: number[],
    uvs: number[],
    indices: number[],
    cx: number,
    cy: number,
    cz: number,
    rx: number,
    ry: number,
    rz: number,
    halfW: number,
    halfH: number,
    nx: number,
    ny: number,
    nz: number,
    u0: number,
    v0: number,
    u1: number,
    v1: number
  ) => {
    const base = positions.length / 3;
    // Bottom-left, bottom-right, top-right, top-left (CCW facing outward)
    positions.push(
      cx - rx * halfW, cy - halfH, cz - rz * halfW,
      cx + rx * halfW, cy - halfH, cz + rz * halfW,
      cx + rx * halfW, cy + halfH, cz + rz * halfW,
      cx - rx * halfW, cy + halfH, cz - rz * halfW
    );
    for (let k = 0; k < 4; k++) {
      normals.push(nx, ny, nz);
    }
    uvs.push(u0, v0, u1, v0, u1, v1, u0, v1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  // Atlas cell UV inset avoids bleeding between adjacent interior rooms
  const uvPad = 0.004;

  for (const offset of options.towerOffsets) {
    const baseBottomY = offset.y - options.towerHeightM * 0.5 + 3.2;
    const usableH = options.towerHeightM - 6.0;
    const cellH = usableH / rows;
    const paneHalfH = (cellH * (1 - spandrelFracY)) * 0.5;

    for (const face of faces) {
      const [fnx, fny, fnz] = face.normal;
      const [frx, fry, frz] = face.right;
      const cellW = face.spanW / columns;
      const paneHalfW = (cellW * (1 - mullionFracX)) * 0.5;

      for (let r = 0; r < rows; r++) {
        const cy = baseBottomY + (r + 0.5) * cellH;
        for (let c = 0; c < columns; c++) {
          const lateral = (c + 0.5) * cellW - face.spanW * 0.5;
          // Interior sits just outside concrete wall (+0.03 m); tilted glass sits +0.11 m further out
          const interiorDist = face.faceDist + 0.03;
          const glassDist = interiorDist + WINDOW_GLASS_CONSTANTS.recessDepthM;
          const cxBase = offset.x + fnx * glassDist + frx * lateral;
          const czBase = offset.z + fnz * glassDist + frz * lateral;

          const tilt = computeTiltedPanelNormal(
            { x: fnx, y: fny, z: fnz },
            rng(),
            rng(),
            maxTiltDeg
          );
          if (tilt.tiltAngleDeg > maxAppliedTiltDeg) {
            maxAppliedTiltDeg = tilt.tiltAngleDeg;
          }

          // Glass pane (flush with mullion frame, normal tilted up to 0.3°)
          pushQuad(
            glassPositions,
            glassNormals,
            glassUvs,
            glassIndices,
            cxBase,
            cy,
            czBase,
            frx,
            fry,
            frz,
            paneHalfW,
            paneHalfH,
            tilt.nx,
            tilt.ny,
            tilt.nz,
            0,
            0,
            1,
            1
          );

          // Recessed interior room backing (slightly deeper for real parallax behind glass)
          const isLit = isWindowLitWithCurtainsAndLamp(totalPanels, litRatio);
          if (isLit) litCurtainLampPanels++;
          const variantCol = Math.floor(rng() * 4);
          // CanvasTexture flipY=true maps canvas bottom (lamp base) to v=0 and canvas top (ceiling/pendant) to v=1.
          const u0 = variantCol * 0.25 + uvPad;
          const u1 = (variantCol + 1) * 0.25 - uvPad;
          const v0 = isLit ? uvPad : 0.5 + uvPad;
          const v1 = isLit ? 0.5 - uvPad : 1.0 - uvPad;

          pushQuad(
            intPositions,
            intNormals,
            intUvs,
            intIndices,
            cxBase - fnx * WINDOW_GLASS_CONSTANTS.recessDepthM,
            cy,
            czBase - fnz * WINDOW_GLASS_CONSTANTS.recessDepthM,
            frx,
            fry,
            frz,
            paneHalfW * 0.99,
            paneHalfH * 0.99,
            fnx,
            fny,
            fnz,
            u0,
            v0,
            u1,
            v1
          );

          totalPanels++;
        }
      }
    }
  }

  const glassGeo = new THREE.BufferGeometry();
  glassGeo.setAttribute('position', new THREE.Float32BufferAttribute(glassPositions, 3));
  glassGeo.setAttribute('normal', new THREE.Float32BufferAttribute(glassNormals, 3));
  glassGeo.setAttribute('uv', new THREE.Float32BufferAttribute(glassUvs, 2));
  glassGeo.setIndex(glassIndices);
  glassGeo.computeBoundingSphere();

  const glassMesh = new THREE.Mesh(glassGeo, sharedGlassMaterial);
  glassMesh.name = 'tower_window_glass';
  glassMesh.userData.excludeFromGtao = true;
  glassMesh.renderOrder = 2;

  const intGeo = new THREE.BufferGeometry();
  intGeo.setAttribute('position', new THREE.Float32BufferAttribute(intPositions, 3));
  intGeo.setAttribute('normal', new THREE.Float32BufferAttribute(intNormals, 3));
  intGeo.setAttribute('uv', new THREE.Float32BufferAttribute(intUvs, 2));
  intGeo.setIndex(intIndices);
  intGeo.computeBoundingSphere();

  const interiorAtlas = createWindowInteriorAtlasTexture(maxAnisotropy);
  const interiorMat = new THREE.MeshBasicMaterial({
    map: interiorAtlas,
    toneMapped: true,
    fog: true,
  });
  const interiorMesh = new THREE.Mesh(intGeo, interiorMat);
  interiorMesh.name = 'tower_window_interiors';
  interiorMesh.renderOrder = 1;

  return {
    glassMesh,
    interiorMesh,
    totalPanels,
    litCurtainLampPanels,
    maxAppliedTiltDeg: Number(maxAppliedTiltDeg.toFixed(4)),
    dispose: () => {
      glassGeo.dispose();
      intGeo.dispose();
      interiorAtlas.dispose();
      interiorMat.dispose();
    },
  };
}
