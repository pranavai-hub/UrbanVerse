export const POLY_HAVEN_GOLDEN_HOUR_HDRI_ID = 'qwantani_sunset_puresky';
export const POLY_HAVEN_GOLDEN_HOUR_HDRI_URL =
  'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/qwantani_sunset_puresky_4k.hdr';
export const POLY_HAVEN_GOLDEN_HOUR_SUN_COLOR_HEX = 0xffd2a1;
export const POLY_HAVEN_GOLDEN_HOUR_EXPOSURE = 1.0;
export const POLY_HAVEN_GOLDEN_HOUR_ENV_INTENSITY = 0.36;
export const POLY_HAVEN_GOLDEN_HOUR_SUN_INTENSITY = 2.6;

export interface DetectedHdrSun {
  direction: { x: number; y: number; z: number };
  uv: { u: number; v: number };
  elevationDeg: number;
  azimuthDeg: number;
  peakLuminance: number;
}

export interface PolyHavenHdriStats {
  assetId: string;
  url: string;
  loaded: boolean;
  width: number;
  height: number;
  mapping: string;
  exposure: number;
  environmentIntensity: number;
  sunColorHex: string;
  sunIntensity: number;
  sunDirection: { x: number; y: number; z: number } | null;
  sunElevationDeg: number | null;
  sunAzimuthDeg: number | null;
  peakLuminance: number | null;
  horizonColorHex: string | null;
  error: string | null;
}

/**
 * Exact inverse of Three.js ShaderChunk/common.glsl.js `equirectUv(dir)`:
 *   u = atan(dir.z, dir.x) / (2 * PI) + 0.5
 *   v = asin(clamp(dir.y, -1.0, 1.0)) / PI + 0.5
 */
export function equirectUvToDirection(
  u: number,
  v: number
): { x: number; y: number; z: number } {
  const phi = (u - 0.5) * Math.PI * 2;
  const lat = (v - 0.5) * Math.PI;
  const cosLat = Math.cos(lat);
  const x = cosLat * Math.cos(phi);
  const y = Math.sin(lat);
  const z = cosLat * Math.sin(phi);
  const len = Math.hypot(x, y, z) || 1;
  return { x: x / len, y: y / len, z: z / len };
}

function rgbLuminance(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Scans the upper hemisphere of a linear RGBA Float32/Uint16-decoded equirectangular HDR buffer
 * and computes a luminance-weighted centroid around the brightest sun pixels.
 *
 * Three.js `HDRLoader` stores parsed buffers with `flipY = true`:
 * row `0` corresponds to `v = 1` (zenith +Y) and row `height - 1` corresponds to `v = 0` (nadir -Y).
 */
export function findSunDirectionInEquirectangularHdr(
  rgba: Float32Array | ArrayLike<number>,
  width: number,
  height: number,
  flipY = true
): DetectedHdrSun {
  const upperRows = Math.max(1, Math.floor(height * 0.56));
  const startRow = flipY ? 0 : Math.max(0, height - upperRows);
  const endRow = flipY ? upperRows : height;

  // Step coarsely to locate the peak quickly even on 4096x2048 HDRIs (8.3M pixels)
  const strideX = width >= 2048 ? 4 : 1;
  const strideY = height >= 1024 ? 4 : 1;

  let peakLum = -1;
  let peakX = Math.floor(width * 0.5);
  let peakY = Math.floor(height * 0.42);

  for (let y = startRow; y < endRow; y += strideY) {
    const v = flipY ? 1 - (y + 0.5) / height : (y + 0.5) / height;
    if (v < 0.49) continue;
    const rowOffset = y * width * 4;
    for (let x = 0; x < width; x += strideX) {
      const idx = rowOffset + x * 4;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];
      if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) continue;
      const lum = rgbLuminance(r, g, b);
      if (lum > peakLum) {
        peakLum = lum;
        peakX = x;
        peakY = y;
      }
    }
  }

  // Refine tightly around the coarse peak
  const refineRadiusX = strideX * 4;
  const refineRadiusY = strideY * 4;
  let sumX = 0;
  let sumY = 0;
  let sumZ = 0;
  let sumWeight = 0;
  const fineThreshold = Math.max(0.01, peakLum * 0.45);

  const rx0 = peakX - refineRadiusX;
  const rx1 = peakX + refineRadiusX;
  const ry0 = Math.max(0, peakY - refineRadiusY);
  const ry1 = Math.min(height - 1, peakY + refineRadiusY);

  // First pass in refine box to capture exact unclipped maximum
  for (let y = ry0; y <= ry1; y++) {
    const rowOffset = y * width * 4;
    for (let wx = rx0; wx <= rx1; wx++) {
      const x = ((wx % width) + width) % width;
      const idx = rowOffset + x * 4;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];
      if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) continue;
      const lum = rgbLuminance(r, g, b);
      if (lum > peakLum) {
        peakLum = lum;
      }
    }
  }

  const weightThreshold = Math.max(fineThreshold, peakLum * 0.5);
  for (let y = ry0; y <= ry1; y++) {
    const v = flipY ? 1 - (y + 0.5) / height : (y + 0.5) / height;
    const rowOffset = y * width * 4;
    for (let wx = rx0; wx <= rx1; wx++) {
      const x = ((wx % width) + width) % width;
      const idx = rowOffset + x * 4;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];
      if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) continue;
      const lum = rgbLuminance(r, g, b);
      if (lum < weightThreshold) continue;
      const u = (x + 0.5) / width;
      const dir = equirectUvToDirection(u, v);
      sumX += dir.x * lum;
      sumY += dir.y * lum;
      sumZ += dir.z * lum;
      sumWeight += lum;
    }
  }

  let dir: { x: number; y: number; z: number };
  let uv: { u: number; v: number };
  if (sumWeight > 0) {
    const len = Math.hypot(sumX, sumY, sumZ) || 1;
    dir = { x: sumX / len, y: sumY / len, z: sumZ / len };
    uv = {
      u: Math.atan2(dir.z, dir.x) / (Math.PI * 2) + 0.5,
      v: Math.asin(Math.max(-1, Math.min(1, dir.y))) / Math.PI + 0.5,
    };
  } else {
    const u = (peakX + 0.5) / width;
    const v = flipY ? 1 - (peakY + 0.5) / height : (peakY + 0.5) / height;
    dir = equirectUvToDirection(u, v);
    uv = { u, v };
  }

  const elevationDeg = Math.asin(Math.max(-1, Math.min(1, dir.y))) * (180 / Math.PI);
  const azimuthDeg = Math.atan2(dir.z, dir.x) * (180 / Math.PI);

  return {
    direction: dir,
    uv,
    elevationDeg,
    azimuthDeg,
    peakLuminance: Math.max(0, peakLum),
  };
}

function linearToSrgbByte(c: number): number {
  const clamped = Math.max(0, Math.min(1, c));
  const srgb = clamped <= 0.0031308 ? clamped * 12.92 : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  return Math.round(Math.max(0, Math.min(255, srgb * 255)));
}

/**
 * Samples a calm horizon band from the HDRI (clamping super-bright sun disc spikes <= 1.6 linear)
 * so linear fog blends cleanly into the golden-hour horizon without blowing out.
 */
export function sampleHorizonColorHexFromHdr(
  rgba: Float32Array | ArrayLike<number>,
  width: number,
  height: number,
  flipY = true
): number {
  // Sample narrow elevation band around +2 to +8 degrees above horizon (v = 0.51 .. 0.545)
  const vMin = 0.51;
  const vMax = 0.545;
  const rowA = Math.max(0, Math.min(height - 1, Math.floor((flipY ? 1 - vMax : vMin) * height)));
  const rowB = Math.max(0, Math.min(height - 1, Math.floor((flipY ? 1 - vMin : vMax) * height)));
  const yStart = Math.min(rowA, rowB);
  const yEnd = Math.max(rowA, rowB);
  const stepX = Math.max(1, Math.floor(width / 128));
  const stepY = Math.max(1, Math.floor((yEnd - yStart + 1) / 8));

  let sr = 0;
  let sg = 0;
  let sb = 0;
  let count = 0;

  for (let y = yStart; y <= yEnd; y += stepY) {
    const rowOffset = y * width * 4;
    for (let x = 0; x < width; x += stepX) {
      const idx = rowOffset + x * 4;
      const r = Math.max(0, rgba[idx]);
      const g = Math.max(0, rgba[idx + 1]);
      const b = Math.max(0, rgba[idx + 2]);
      if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) continue;
      // Hue-preserving cap: ignore extreme sun-disc pixels and keep warm sky chromaticity
      const maxC = Math.max(r, g, b);
      if (maxC > 2.5) continue;
      const scale = maxC > 0.9 ? 0.9 / maxC : 1.0;
      sr += r * scale;
      sg += g * scale;
      sb += b * scale;
      count++;
    }
  }

  if (count === 0) return 0xd4b292;

  // Approximate ACES-like gentle shoulder before sRGB conversion so fog matches tone-mapped sky
  const ar = sr / count;
  const ag = sg / count;
  const ab = sb / count;
  const tonemap = (c: number) => (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);

  const R = linearToSrgbByte(tonemap(ar));
  const G = linearToSrgbByte(tonemap(ag));
  const B = linearToSrgbByte(tonemap(ab));
  return (R << 16) | (G << 8) | B;
}
