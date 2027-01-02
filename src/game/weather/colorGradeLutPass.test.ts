import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LUTCubeLoader } from 'three/addons/loaders/LUTCubeLoader.js';
import {
  COLOR_GRADE_GRAIN_STRENGTH,
  COLOR_GRADE_LUT_INTENSITY,
  COLOR_GRADE_LUT_SIZE,
  COLOR_GRADE_VIGNETTE_STRENGTH,
  ColorGradeFinishShader,
  computeImageGradeMetrics,
  createBalancedGradeLutTexture,
  evaluateBalancedGradeRgb,
  generateCubeLutText,
} from './colorGradeLutPass';

test('colour grade constants match exact 60% LUT, light vignette, and very fine grain spec', () => {
  assert.equal(COLOR_GRADE_LUT_SIZE, 33);
  assert.equal(COLOR_GRADE_LUT_INTENSITY, 0.6);
  assert.ok(COLOR_GRADE_VIGNETTE_STRENGTH > 0.05 && COLOR_GRADE_VIGNETTE_STRENGTH <= 0.18);
  assert.ok(COLOR_GRADE_GRAIN_STRENGTH > 0.005 && COLOR_GRADE_GRAIN_STRENGTH <= 0.025);
});

test('public/luts/urbanverse_grade.cube exists and parses cleanly with Three.js LUTCubeLoader', () => {
  const cubeText = fs.readFileSync('public/luts/urbanverse_grade.cube', 'utf8');
  const loader = new LUTCubeLoader();
  const parsed = loader.parse(cubeText);
  assert.equal(parsed.size, 33);
  assert.equal(parsed.texture3D.image.width, 33);
  assert.equal(parsed.texture3D.image.height, 33);
  assert.equal(parsed.texture3D.image.depth, 33);
  assert.ok(parsed.texture3D.image.data);
  assert.equal(parsed.texture3D.image.data.length, 33 * 33 * 33 * 4);
  parsed.texture3D.dispose();
});

test('grey veil removed, white walls stay white (not orange), shadows slightly cool, greens deeper, sky preserved', () => {
  const blend60 = (r: number, g: number, b: number): [number, number, number] => {
    const [or, og, ob] = evaluateBalancedGradeRgb(r, g, b);
    return [r * 0.4 + or * 0.6, g * 0.4 + og * 0.6, b * 0.4 + ob * 0.6];
  };

  // Darkest black / hazy grey veil pulled cleanly toward black
  const [vr, vg, vb] = blend60(0.05, 0.05, 0.05);
  assert.ok(vr < 0.032 && vg < 0.032 && vb < 0.032, `grey veil should drop near black, got ${vr}`);

  // Slightly cool shadows
  const [sr, , sb] = blend60(0.2, 0.2, 0.2);
  assert.ok(sb - sr > 0.015, `shadows should be slightly cool, R-B=${sr - sb}`);

  // CRITICAL: Neutral white walls MUST remain strictly neutral white, not orange!
  for (const w of [0.78, 0.85, 0.92, 0.98]) {
    const [wr, wg, wb] = blend60(w, w, w);
    assert.ok(
      Math.abs(wr - wb) <= 0.004 && Math.abs(wr - wg) <= 0.004,
      `white wall (${w}) turned tinted: [${wr}, ${wg}, ${wb}]`
    );
  }

  // Warm sunlit highlights gain gentle warmth (non-neutral highlight)
  const [hr, , hb] = blend60(0.82, 0.72, 0.6);
  assert.ok(hr - hb > 0.82 - 0.6 + 0.01, `warm highlight should stay warm and subtly enhanced`);

  // Deep natural foliage greens
  const [gr, gg, gb] = blend60(0.22, 0.52, 0.18);
  const inGreenLuma = 0.2126 * 0.22 + 0.7152 * 0.52 + 0.0722 * 0.18;
  const outGreenLuma = 0.2126 * gr + 0.7152 * gg + 0.0722 * gb;
  assert.ok(outGreenLuma < inGreenLuma - 0.015, `foliage green should deepen: ${inGreenLuma} -> ${outGreenLuma}`);

  // Sky highlights retain separation (never crushed flat white)
  const skyA = blend60(0.75, 0.84, 0.94);
  const skyB = blend60(0.86, 0.92, 0.99);
  const skyC = blend60(0.95, 0.97, 1.0);
  assert.ok(skyA[2] < skyB[2] && skyB[2] < skyC[2], 'sky highlight steps must stay monotonically distinct');
});

test('fallback Data3DTexture, cube generator, finish shader, and metrics helper behave properly', () => {
  const tex = createBalancedGradeLutTexture(9);
  assert.equal(tex.image.width, 9);
  assert.ok(tex.image.data);
  assert.equal(tex.image.data.length, 9 * 9 * 9 * 4);
  tex.dispose();

  const smallCube = generateCubeLutText(5);
  assert.ok(smallCube.includes('LUT_3D_SIZE 5'));
  assert.equal(smallCube.trim().split('\n').length, 4 + 125);

  assert.ok(ColorGradeFinishShader.fragmentShader.includes('uSplitX'));
  assert.ok(ColorGradeFinishShader.fragmentShader.includes('uVignette'));
  assert.ok(ColorGradeFinishShader.fragmentShader.includes('uGrain'));
  assert.ok(ColorGradeFinishShader.fragmentShader.includes('tBefore'));

  const sample = new Uint8Array(100 * 4);
  for (let i = 0; i < 100; i++) {
    const v = Math.round((i / 99) * 255);
    sample[i * 4] = v;
    sample[i * 4 + 1] = v;
    sample[i * 4 + 2] = v;
    sample[i * 4 + 3] = 255;
  }
  const m = computeImageGradeMetrics(sample);
  assert.ok(m.darkest1PctLuma <= 0.02);
  assert.ok(m.medianLuma > 0.45 && m.medianLuma < 0.55);
  assert.ok(m.brightest1PctLuma >= 0.98);
});
