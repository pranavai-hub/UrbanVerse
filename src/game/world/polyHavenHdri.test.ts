import test from 'node:test';
import assert from 'node:assert/strict';
import {
  POLY_HAVEN_GOLDEN_HOUR_ENV_INTENSITY,
  POLY_HAVEN_GOLDEN_HOUR_EXPOSURE,
  POLY_HAVEN_GOLDEN_HOUR_HDRI_ID,
  POLY_HAVEN_GOLDEN_HOUR_HDRI_URL,
  POLY_HAVEN_GOLDEN_HOUR_SUN_COLOR_HEX,
  equirectUvToDirection,
  findSunDirectionInEquirectangularHdr,
  sampleHorizonColorHexFromHdr,
} from './polyHavenHdri';

function directionToEquirectUv(x: number, y: number, z: number): { u: number; v: number } {
  const len = Math.hypot(x, y, z) || 1;
  const dx = x / len;
  const dy = y / len;
  const dz = z / len;
  return {
    u: Math.atan2(dz, dx) / (Math.PI * 2) + 0.5,
    v: Math.asin(Math.max(-1, Math.min(1, dy))) / Math.PI + 0.5,
  };
}

test('equirectUvToDirection is the exact inverse of Three.js equirectUv', () => {
  const samples = [
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: -0.6, y: 0.4, z: 0.69 },
    { x: 0.72, y: 0.28, z: -0.63 },
  ];
  for (const s of samples) {
    const len = Math.hypot(s.x, s.y, s.z);
    const nx = s.x / len;
    const ny = s.y / len;
    const nz = s.z / len;
    const uv = directionToEquirectUv(nx, ny, nz);
    const back = equirectUvToDirection(uv.u, uv.v);
    assert.ok(Math.abs(back.x - nx) < 1e-6);
    assert.ok(Math.abs(back.y - ny) < 1e-6);
    assert.ok(Math.abs(back.z - nz) < 1e-6);
  }
});

test('findSunDirectionInEquirectangularHdr locates brightest sun pixel accurately with flipY=true', () => {
  const w = 128;
  const h = 64;
  const rgba = new Float32Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    rgba[i * 4] = 0.2;
    rgba[i * 4 + 1] = 0.25;
    rgba[i * 4 + 2] = 0.35;
    rgba[i * 4 + 3] = 1.0;
  }

  const targetDir = { x: 0.7, y: 0.25, z: -0.67 };
  const targetLen = Math.hypot(targetDir.x, targetDir.y, targetDir.z);
  const nx = targetDir.x / targetLen;
  const ny = targetDir.y / targetLen;
  const nz = targetDir.z / targetLen;
  const uv = directionToEquirectUv(nx, ny, nz);

  const px = Math.min(w - 1, Math.max(0, Math.floor(uv.u * w)));
  // flipY=true: row 0 is v=1 (top)
  const py = Math.min(h - 1, Math.max(0, Math.floor((1 - uv.v) * h)));
  const idx = (py * w + px) * 4;
  rgba[idx] = 85.0;
  rgba[idx + 1] = 62.0;
  rgba[idx + 2] = 35.0;

  const detected = findSunDirectionInEquirectangularHdr(rgba, w, h, true);
  const dot = detected.direction.x * nx + detected.direction.y * ny + detected.direction.z * nz;
  assert.ok(dot > 0.995, `Expected dot > 0.995, got ${dot}`);
  assert.ok(detected.peakLuminance > 50);
  assert.ok(detected.elevationDeg > 10 && detected.elevationDeg < 22);
});

test('sampleHorizonColorHexFromHdr ignores solar disc spikes and returns valid warm color', () => {
  const w = 64;
  const h = 32;
  const rgba = new Float32Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    rgba[i * 4] = 0.9;
    rgba[i * 4 + 1] = 0.55;
    rgba[i * 4 + 2] = 0.35;
    rgba[i * 4 + 3] = 1.0;
  }
  // Insert huge solar spike right at horizon band
  const spikeRow = Math.floor((1 - 0.52) * h);
  const spikeIdx = (spikeRow * w + 10) * 4;
  rgba[spikeIdx] = 5000.0;
  rgba[spikeIdx + 1] = 4000.0;
  rgba[spikeIdx + 2] = 3000.0;

  const hex = sampleHorizonColorHexFromHdr(rgba, w, h, true);
  const r = (hex >> 16) & 0xff;
  const g = (hex >> 8) & 0xff;
  const b = hex & 0xff;
  assert.ok(r > g && g > b, `Expected warm horizon tint, got #${hex.toString(16)}`);
  assert.ok(hex > 0 && hex <= 0xffffff);
});

test('Poly Haven golden hour config constants match specification', () => {
  assert.equal(POLY_HAVEN_GOLDEN_HOUR_HDRI_ID, 'qwantani_sunset_puresky');
  assert.ok(POLY_HAVEN_GOLDEN_HOUR_HDRI_URL.includes('_4k.hdr'));
  assert.equal(POLY_HAVEN_GOLDEN_HOUR_SUN_COLOR_HEX, 0xffd2a1);
  assert.equal(POLY_HAVEN_GOLDEN_HOUR_EXPOSURE, 1.0);
  assert.ok(POLY_HAVEN_GOLDEN_HOUR_ENV_INTENSITY > 0 && POLY_HAVEN_GOLDEN_HOUR_ENV_INTENSITY <= 0.5);
});
