import * as THREE from 'three';

/**
 * Shared procedural PBR normal map, albedo, roughness & road-crack generator
 * for asphalt (with branching cracks), concrete pavers, stucco plaster,
 * furrowed tree bark, and woven clothing textiles.
 *
 * Zero external image dependencies — all textures are synthesized mathematically
 * from tileable heightfields and wrapped Sobel/central-difference tangent normals.
 */

export type SurfaceNormalKind = 'asphalt' | 'pavers' | 'plaster' | 'bark' | 'clothes';

export interface RoadCrackPlacement {
  x: number;
  z: number;
  width: number;
  length: number;
  rotY: number;
  opacity: number;
}

export interface SurfacePbrMapPair {
  albedoMap: THREE.CanvasTexture | null;
  normalMap: THREE.CanvasTexture | null;
  roughnessMap?: THREE.CanvasTexture | null;
}

const _textureCache = new Map<string, THREE.CanvasTexture>();

function hash2d(x: number, y: number, salt: number): number {
  let n =
    Math.imul(x + 131, 374761393) +
    Math.imul(y + 257, 668265263) +
    Math.imul(salt, 1274126177);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function periodicValueNoise(
  u: number,
  v: number,
  freqX: number,
  freqY: number,
  salt: number
): number {
  const gx = u * freqX;
  const gy = v * freqY;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  const fx = gx - ix;
  const fy = gy - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);

  const x0 = ((ix % freqX) + freqX) % freqX;
  const x1 = (x0 + 1) % freqX;
  const y0 = ((iy % freqY) + freqY) % freqY;
  const y1 = (y0 + 1) % freqY;

  const a = hash2d(x0, y0, salt);
  const b = hash2d(x1, y0, salt);
  const c = hash2d(x0, y1, salt);
  const d = hash2d(x1, y1, salt);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function distanceToSegmentPeriodic(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  let dx = px - ax;
  let dy = py - ay;
  if (dx > 0.5) dx -= 1;
  else if (dx < -0.5) dx += 1;
  if (dy > 0.5) dy -= 1;
  else if (dy < -0.5) dy += 1;

  const segX = bx - ax;
  const segY = by - ay;
  const lenSq = segX * segX + segY * segY;
  if (lenSq <= 1e-9) return Math.hypot(dx, dy);
  const t = clamp01((dx * segX + dy * segY) / lenSq);
  return Math.hypot(dx - segX * t, dy - segY * t);
}

interface CrackSegment {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  width: number;
  depth: number;
}

function buildCrackNetwork(seed: number, branchCount: number): CrackSegment[] {
  const segs: CrackSegment[] = [];
  let state = seed >>> 0;
  const rand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };

  for (let b = 0; b < branchCount; b++) {
    let x = 0.08 + rand() * 0.84;
    let y = rand();
    let angle = (rand() > 0.5 ? Math.PI * 0.5 : 0) + (rand() - 0.5) * 0.9;
    const steps = 6 + Math.floor(rand() * 7);
    const baseWidth = 0.0045 + rand() * 0.004;
    const baseDepth = 0.52 + rand() * 0.36;

    for (let s = 0; s < steps; s++) {
      const len = 0.025 + rand() * 0.04;
      angle += (rand() - 0.5) * 0.85;
      const nx = x + Math.cos(angle) * len;
      const ny = y + Math.sin(angle) * len;
      segs.push({
        ax: x,
        ay: y,
        bx: nx,
        by: ny,
        width: baseWidth * (1 - (s / steps) * 0.55),
        depth: baseDepth * (1 - (s / steps) * 0.4),
      });

      // Secondary fork cracks for realistic weathered asphalt branching
      if (s >= 1 && s <= steps - 2 && rand() > 0.52) {
        const forkDir = rand() > 0.5 ? 1 : -1;
        let fx = nx;
        let fy = ny;
        let fAngle = angle + forkDir * (0.45 + rand() * 0.65);
        const fSteps = 2 + Math.floor(rand() * 3);
        for (let fs = 0; fs < fSteps; fs++) {
          const fLen = 0.018 + rand() * 0.026;
          fAngle += (rand() - 0.5) * 0.7;
          const fnx = fx + Math.cos(fAngle) * fLen;
          const fny = fy + Math.sin(fAngle) * fLen;
          segs.push({
            ax: fx,
            ay: fy,
            bx: fnx,
            by: fny,
            width: baseWidth * 0.55 * (1 - fs * 0.25),
            depth: baseDepth * 0.65,
          });
          fx = fnx;
          fy = fny;
        }
      }
      x = nx;
      y = ny;
    }
  }
  return segs;
}

/**
 * Pure, deterministic, tileable heightfield generator for all 5 target PBR surfaces.
 * Values are normalized to [0, 1].
 */
export function generateSurfaceHeightField(
  kind: SurfaceNormalKind,
  size: number
): Float32Array {
  const heights = new Float32Array(size * size);
  const asphaltCracks = kind === 'asphalt' ? buildCrackNetwork(42071, 7) : [];

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      let h = 0.5;

      switch (kind) {
        case 'asphalt': {
          const fine = hash2d(x, y, 17);
          const grit = periodicValueNoise(u, v, 32, 32, 29);
          const patch = periodicValueNoise(u, v, 6, 6, 53);
          const wheelWear =
            Math.exp(-Math.pow((u - 0.28) / 0.11, 2)) +
            Math.exp(-Math.pow((u - 0.72) / 0.11, 2));
          h = 0.66 + (grit - 0.5) * 0.22 + (fine - 0.5) * 0.14 + (patch - 0.5) * 0.12 - wheelWear * 0.04;

          let crackCarve = 0;
          let lipRaise = 0;
          for (let i = 0; i < asphaltCracks.length; i++) {
            const c = asphaltCracks[i];
            const d = distanceToSegmentPeriodic(u, v, c.ax, c.ay, c.bx, c.by);
            if (d < c.width) {
              const profile = 1 - d / c.width;
              const carve = c.depth * profile * profile;
              if (carve > crackCarve) crackCarve = carve;
            } else if (d < c.width * 2.1) {
              const edge = 1 - (d - c.width) / (c.width * 1.1);
              if (edge * 0.08 > lipRaise) lipRaise = edge * 0.08;
            }
          }
          h = h + lipRaise - crackCarve;
          break;
        }
        case 'pavers': {
          const rows = 8;
          const cols = 4;
          const rowIdx = Math.floor(v * rows);
          const rv = (v * rows) % 1;
          const cu = (u * cols + (rowIdx % 2) * 0.5) % 1;
          const jointV = Math.min(rv, 1 - rv);
          const jointU = Math.min(cu, 1 - cu) * 2.0;
          const bevel = Math.min(1, Math.min(jointV, jointU) / 0.11);
          const slabBias = (hash2d(Math.floor(u * cols + (rowIdx % 2) * 0.5) % cols, rowIdx, 91) - 0.5) * 0.16;
          const stoneGrain = periodicValueNoise(u, v, 24, 24, 113) * 0.12 + hash2d(x, y, 131) * 0.06;
          h = bevel < 0.42 ? 0.04 + bevel * 0.18 : 0.68 + bevel * 0.16 + slabBias + stoneGrain - 0.08;
          break;
        }
        case 'plaster': {
          const trowel = periodicValueNoise(u, v, 8, 8, 211);
          const stipple = periodicValueNoise(u, v, 24, 24, 223);
          const sand = hash2d(x, y, 229);
          const sweep = Math.sin(u * Math.PI * 6 + trowel * 4.2) * 0.07;
          h = 0.5 + (trowel - 0.5) * 0.34 + (stipple - 0.5) * 0.24 + (sand - 0.5) * 0.14 + sweep;
          break;
        }
        case 'bark': {
          const warp = periodicValueNoise(u, v, 6, 4, 307) * 0.18;
          const ridge = Math.sin((u * 14 + warp * 3.5) * Math.PI * 2);
          const subRidge = Math.sin((u * 28 - warp * 2.1) * Math.PI * 2) * 0.45;
          const crossFissure = periodicValueNoise(u, v, 10, 26, 331);
          const flake = periodicValueNoise(u, v, 18, 42, 349);
          const crackCut = crossFissure < 0.28 ? (0.28 - crossFissure) * 1.1 : 0;
          h = 0.54 + ridge * 0.24 + subRidge * 0.14 + (flake - 0.5) * 0.16 - crackCut;
          break;
        }
        case 'clothes': {
          const freq = 16;
          const fu = (u * freq) % 1;
          const fv = (v * freq) % 1;
          const cellX = Math.floor(u * freq);
          const cellY = Math.floor(v * freq);
          const overWarp = (cellX + cellY) % 2 === 0;
          const warp = Math.sin(fu * Math.PI);
          const weft = Math.sin(fv * Math.PI);
          const weave = overWarp ? warp * 0.72 + weft * 0.28 : weft * 0.72 + warp * 0.28;
          const threadNoise = hash2d(x, y, 409) * 0.08;
          const softFold = Math.sin(v * Math.PI * 4 + periodicValueNoise(u, v, 4, 4, 419) * 2.0) * 0.06;
          h = 0.28 + weave * 0.56 + threadNoise + softFold;
          break;
        }
      }

      heights[y * size + x] = clamp01(h);
    }
  }

  return heights;
}

/**
 * Pure wrapped central-difference normal map encoder producing seamless RGBA bytes.
 * Returns tangent-space OpenGL normal map pixels (R=X, G=Y, B=Z, A=255).
 */
export function heightFieldToNormalRgba(
  heights: Float32Array,
  size: number,
  strength = 2.6
): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const hL = heights[y * size + xm];
      const hR = heights[y * size + xp];
      const hU = heights[ym * size + x];
      const hD = heights[yp * size + x];

      const dx = (hL - hR) * strength;
      const dy = (hU - hD) * strength;
      const invLen = 1 / Math.hypot(dx, dy, 1);

      const idx = (y * size + x) * 4;
      rgba[idx] = Math.round(clamp01(dx * invLen * 0.5 + 0.5) * 255);
      rgba[idx + 1] = Math.round(clamp01(dy * invLen * 0.5 + 0.5) * 255);
      rgba[idx + 2] = Math.round(clamp01(invLen * 0.5 + 0.5) * 255);
      rgba[idx + 3] = 255;
    }
  }
  return rgba;
}

function makeCanvas(size: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  srgb: boolean,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.generateMipmaps = true;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

function buildNormalCanvasFromHeights(
  heights: Float32Array,
  size: number,
  strength: number
): HTMLCanvasElement {
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const rgba = heightFieldToNormalRgba(heights, size, strength);
  img.data.set(rgba);
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/**
 * Generates cracked asphalt PBR maps (albedo with lane markings + cracks, normalMap, roughnessMap).
 */
export function getAsphaltPbrMaps(maxAnisotropy = 4): SurfacePbrMapPair {
  if (typeof document === 'undefined') {
    return { albedoMap: null, normalMap: null, roughnessMap: null };
  }
  const aKey = 'surf_asphalt_albedo_v2';
  const nKey = 'surf_asphalt_normal_v2';
  const rKey = 'surf_asphalt_rough_v2';
  if (_textureCache.has(aKey) && _textureCache.has(nKey) && _textureCache.has(rKey)) {
    return {
      albedoMap: _textureCache.get(aKey)!,
      normalMap: _textureCache.get(nKey)!,
      roughnessMap: _textureCache.get(rKey)!,
    };
  }

  const size = 256;
  const heights = generateSurfaceHeightField('asphalt', size);

  const aCanvas = makeCanvas(size);
  const aCtx = aCanvas.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);

  const rCanvas = makeCanvas(size);
  const rCtx = rCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  for (let i = 0; i < size * size; i++) {
    const h = heights[i];
    const isCrack = h < 0.42;
    const isDeepCrack = h < 0.28;
    const base = isDeepCrack ? 14 : isCrack ? 21 : 30 + Math.round((h - 0.5) * 34);
    const idx = i * 4;
    aImg.data[idx] = Math.max(8, Math.min(82, base));
    aImg.data[idx + 1] = Math.max(10, Math.min(86, base + (isCrack ? 1 : 3)));
    aImg.data[idx + 2] = Math.max(14, Math.min(96, base + (isCrack ? 2 : 7)));
    aImg.data[idx + 3] = 255;

    // Sealed cracks slightly shinier/smoother (tar), surrounding aggregate rougher
    const rough = isDeepCrack ? 132 : isCrack ? 168 : Math.round(clamp01(0.76 + (0.65 - h) * 0.35) * 255);
    rImg.data[idx] = rough;
    rImg.data[idx + 1] = rough;
    rImg.data[idx + 2] = rough;
    rImg.data[idx + 3] = 255;
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  // Dual center amber yellow dividing lines (slightly weathered over cracks)
  aCtx.fillStyle = '#f59e0b';
  aCtx.fillRect(124, 0, 2, size);
  aCtx.fillRect(130, 0, 2, size);

  // Outer white shoulder lines
  aCtx.fillStyle = '#cbd5e1';
  aCtx.fillRect(11, 0, 3, size);
  aCtx.fillRect(242, 0, 3, size);

  // Dashed lane dividers
  aCtx.fillStyle = '#94a3b8';
  for (let y = 8; y < size; y += 32) {
    aCtx.fillRect(68, y, 2, 17);
    aCtx.fillRect(186, y, 2, 17);
  }

  // Paint a couple dark crack lines crossing paint stripes so wear reads physically real
  aCtx.strokeStyle = 'rgba(12,15,20,0.78)';
  aCtx.lineWidth = 1.4;
  for (const seg of buildCrackNetwork(99103, 3)) {
    aCtx.beginPath();
    aCtx.moveTo(seg.ax * size, seg.ay * size);
    aCtx.lineTo(seg.bx * size, seg.by * size);
    aCtx.stroke();
  }

  const nCanvas = buildNormalCanvasFromHeights(heights, size, 3.8);

  const albedoMap = configureTexture(aCanvas, true, maxAnisotropy, 1, 16);
  const normalMap = configureTexture(nCanvas, false, maxAnisotropy, 1, 16);
  const roughnessMap = configureTexture(rCanvas, false, maxAnisotropy, 1, 16);

  _textureCache.set(aKey, albedoMap);
  _textureCache.set(nKey, normalMap);
  _textureCache.set(rKey, roughnessMap);

  return { albedoMap, normalMap, roughnessMap };
}

/**
 * Generates concrete sidewalk paver albedo + tangent-space normal map.
 */
export function getPaverPbrMaps(maxAnisotropy = 4): SurfacePbrMapPair {
  if (typeof document === 'undefined') {
    return { albedoMap: null, normalMap: null };
  }
  const aKey = 'surf_pavers_albedo_v2';
  const nKey = 'surf_pavers_normal_v2';
  if (_textureCache.has(aKey) && _textureCache.has(nKey)) {
    return {
      albedoMap: _textureCache.get(aKey)!,
      normalMap: _textureCache.get(nKey)!,
    };
  }

  const size = 128;
  const heights = generateSurfaceHeightField('pavers', size);
  const aCanvas = makeCanvas(size);
  const aCtx = aCanvas.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);

  for (let i = 0; i < size * size; i++) {
    const h = heights[i];
    const isJoint = h < 0.36;
    const tone = isJoint ? 64 : 118 + Math.round((h - 0.55) * 78);
    const idx = i * 4;
    aImg.data[idx] = Math.max(40, Math.min(205, tone));
    aImg.data[idx + 1] = Math.max(44, Math.min(210, tone + 4));
    aImg.data[idx + 2] = Math.max(50, Math.min(218, tone + 10));
    aImg.data[idx + 3] = 255;
  }
  aCtx.putImageData(aImg, 0, 0);

  const nCanvas = buildNormalCanvasFromHeights(heights, size, 3.2);
  const albedoMap = configureTexture(aCanvas, true, maxAnisotropy, 6, 4);
  const normalMap = configureTexture(nCanvas, false, maxAnisotropy, 6, 4);
  _textureCache.set(aKey, albedoMap);
  _textureCache.set(nKey, normalMap);
  return { albedoMap, normalMap };
}

/**
 * Generates shared hand-troweled stucco/plaster tangent-space normal map.
 */
export function getPlasterNormalMap(maxAnisotropy = 4): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const nKey = 'surf_plaster_normal_v2';
  if (_textureCache.has(nKey)) return _textureCache.get(nKey)!;

  const size = 128;
  const heights = generateSurfaceHeightField('plaster', size);
  const nCanvas = buildNormalCanvasFromHeights(heights, size, 2.8);
  const normalMap = configureTexture(nCanvas, false, maxAnisotropy, 3, 2);
  _textureCache.set(nKey, normalMap);
  return normalMap;
}

/**
 * Generates deeply furrowed tree bark albedo + tangent-space normal map.
 */
export function getBarkPbrMaps(maxAnisotropy = 4): SurfacePbrMapPair {
  if (typeof document === 'undefined') {
    return { albedoMap: null, normalMap: null };
  }
  const aKey = 'surf_bark_albedo_v2';
  const nKey = 'surf_bark_normal_v2';
  if (_textureCache.has(aKey) && _textureCache.has(nKey)) {
    return {
      albedoMap: _textureCache.get(aKey)!,
      normalMap: _textureCache.get(nKey)!,
    };
  }

  const size = 128;
  const heights = generateSurfaceHeightField('bark', size);
  const aCanvas = makeCanvas(size);
  const aCtx = aCanvas.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);

  for (let i = 0; i < size * size; i++) {
    const h = heights[i];
    const shade = 0.48 + h * 0.62;
    const idx = i * 4;
    aImg.data[idx] = Math.min(255, Math.round(145 * shade));
    aImg.data[idx + 1] = Math.min(255, Math.round(108 * shade));
    aImg.data[idx + 2] = Math.min(255, Math.round(78 * shade));
    aImg.data[idx + 3] = 255;
  }
  aCtx.putImageData(aImg, 0, 0);

  const nCanvas = buildNormalCanvasFromHeights(heights, size, 4.0);
  const albedoMap = configureTexture(aCanvas, true, maxAnisotropy, 2, 3);
  const normalMap = configureTexture(nCanvas, false, maxAnisotropy, 2, 3);
  _textureCache.set(aKey, albedoMap);
  _textureCache.set(nKey, normalMap);
  return { albedoMap, normalMap };
}

/**
 * Generates woven textile clothing tangent-space normal map.
 */
export function getClothesNormalMap(maxAnisotropy = 4): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const nKey = 'surf_clothes_normal_v2';
  if (_textureCache.has(nKey)) return _textureCache.get(nKey)!;

  const size = 128;
  const heights = generateSurfaceHeightField('clothes', size);
  const nCanvas = buildNormalCanvasFromHeights(heights, size, 3.0);
  const normalMap = configureTexture(nCanvas, false, maxAnisotropy, 4, 4);
  _textureCache.set(nKey, normalMap);
  return normalMap;
}

/**
 * Generates transparent branching asphalt crack decal albedo + tangent-space normal maps
 * for instanced world-space road cracking.
 */
export function createRoadCrackDecalMaps(maxAnisotropy = 4): SurfacePbrMapPair {
  if (typeof document === 'undefined') {
    return { albedoMap: null, normalMap: null };
  }
  const aKey = 'surf_road_crack_decal_albedo_v2';
  const nKey = 'surf_road_crack_decal_normal_v2';
  if (_textureCache.has(aKey) && _textureCache.has(nKey)) {
    return {
      albedoMap: _textureCache.get(aKey)!,
      normalMap: _textureCache.get(nKey)!,
    };
  }

  const size = 256;
  const heights = new Float32Array(size * size);
  heights.fill(0.5);

  const aCanvas = makeCanvas(size);
  const aCtx = aCanvas.getContext('2d')!;
  aCtx.clearRect(0, 0, size, size);

  const segs = buildCrackNetwork(77315, 4);
  for (let pass = 0; pass < 2; pass++) {
    aCtx.lineCap = 'round';
    aCtx.lineJoin = 'round';
    for (const s of segs) {
      // Fade cracks cleanly toward decal border
      const mx = (s.ax + s.bx) * 0.5;
      const my = (s.ay + s.by) * 0.5;
      const edgeFade = clamp01(1 - Math.hypot(mx - 0.5, my - 0.5) * 1.9);
      if (edgeFade < 0.08) continue;
      aCtx.strokeStyle =
        pass === 0
          ? `rgba(10,12,16,${(0.32 * edgeFade).toFixed(2)})`
          : `rgba(5,7,10,${(0.92 * edgeFade).toFixed(2)})`;
      aCtx.lineWidth = (pass === 0 ? 7.5 : 2.6) * (0.65 + s.depth * 0.5);
      aCtx.beginPath();
      aCtx.moveTo(s.ax * size, s.ay * size);
      aCtx.lineTo(s.bx * size, s.by * size);
      aCtx.stroke();
    }
  }

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const radial = clamp01(1 - Math.hypot(u - 0.5, v - 0.5) * 1.9);
      if (radial <= 0.02) continue;
      let carve = 0;
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        const d = distanceToSegmentPeriodic(u, v, s.ax, s.ay, s.bx, s.by);
        const w = s.width * 2.4;
        if (d < w) {
          const c = (1 - d / w) * s.depth * 0.85 * radial;
          if (c > carve) carve = c;
        }
      }
      heights[y * size + x] = clamp01(0.5 - carve);
    }
  }

  const nCanvas = buildNormalCanvasFromHeights(heights, size, 4.2);

  const albedoMap = new THREE.CanvasTexture(aCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));

  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));

  _textureCache.set(aKey, albedoMap);
  _textureCache.set(nKey, normalMap);
  return { albedoMap, normalMap };
}

/**
 * Generates deterministic world-space crack decal placements across Vice Bay roads,
 * including foreground wear along Ocean Drive near the player spawn corridor.
 */
export function generateRoadCrackPlacements(seed = 2026): RoadCrackPlacement[] {
  let state = seed >>> 0;
  const rand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };

  const placements: RoadCrackPlacement[] = [
    // Prominent foreground cracks along Ocean Drive around player spawn view
    { x: -2.4, z: 18.5, width: 3.6, length: 4.8, rotY: 0.14, opacity: 0.92 },
    { x: 2.8, z: 11.2, width: 3.2, length: 4.2, rotY: -0.22, opacity: 0.88 },
    { x: -3.2, z: 6.5, width: 4.1, length: 5.0, rotY: 0.35, opacity: 0.94 },
    { x: 1.6, z: -6.8, width: 3.8, length: 4.6, rotY: -0.18, opacity: 0.9 },
    { x: -2.6, z: -16.5, width: 3.9, length: 4.9, rotY: 0.42, opacity: 0.9 },
  ];

  // Ocean Drive (X in [-6.2, 6.2], Z in [-132, 164])
  for (let z = -128; z <= 160; z += 14) {
    if (Math.abs(z % 40) < 5) continue;
    placements.push({
      x: (rand() - 0.5) * 9.0,
      z: z + (rand() - 0.5) * 5.0,
      width: 2.8 + rand() * 2.4,
      length: 3.4 + rand() * 2.8,
      rotY: rand() * Math.PI * 2,
      opacity: 0.72 + rand() * 0.24,
    });
  }

  // West Coastal Route 1 Highway (X around -60)
  for (let z = -104; z <= 160; z += 22) {
    placements.push({
      x: -60 + (rand() - 0.5) * 7.6,
      z: z + (rand() - 0.5) * 6.0,
      width: 3.0 + rand() * 2.2,
      length: 3.6 + rand() * 2.6,
      rotY: rand() * Math.PI * 2,
      opacity: 0.7 + rand() * 0.22,
    });
  }

  // Cross Boulevards
  for (const cz of [-105, -80, -40, 0, 40, 80, 120, 152]) {
    for (let x = -50; x <= 32; x += 20) {
      if (Math.abs(x) < 10) continue;
      placements.push({
        x: x + (rand() - 0.5) * 6.0,
        z: cz + (rand() - 0.5) * 7.0,
        width: 2.6 + rand() * 2.2,
        length: 3.2 + rand() * 2.4,
        rotY: rand() * Math.PI * 2,
        opacity: 0.68 + rand() * 0.24,
      });
    }
  }

  return placements;
}

export function disposeSurfaceNormalMapCache(): void {
  for (const tex of _textureCache.values()) {
    tex.dispose();
  }
  _textureCache.clear();
}
