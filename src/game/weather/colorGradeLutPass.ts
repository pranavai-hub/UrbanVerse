import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

/** Served .cube LUT path loaded via Three.js LUTCubeLoader after OutputPass. */
export const COLOR_GRADE_LUT_URL = '/luts/urbanverse_grade.cube';
export const COLOR_GRADE_LUT_TITLE = 'Urbanverse Balanced Cinema Grade';
/** Standard DaVinci/Adobe 3D LUT cube resolution (33^3 = 35,937 entries). */
export const COLOR_GRADE_LUT_SIZE = 33;
/** Requested LUT blend strength (60% graded, 40% raw tone-mapped OutputPass). */
export const COLOR_GRADE_LUT_INTENSITY = 0.6;
/** Subtle peripheral vignette applied cleanly after LUTPass. */
export const COLOR_GRADE_VIGNETTE_STRENGTH = 0.13;
/** Very fine animated monochrome luminance grain (subtle even on full-brightness phones). */
export const COLOR_GRADE_GRAIN_STRENGTH = 0.015;
/** Keyboard shortcut to toggle the live before/after comparison slider. */
export const COLOR_GRADE_TOGGLE_KEY_CODE = 'KeyG';
export const COLOR_GRADE_TOGGLE_KEY_LABEL = 'G';
export const COLOR_GRADE_DEFAULT_SPLIT = 0.5;

export interface ColorGradeStats {
  activeOnGpu: boolean;
  lutUrl: string;
  lutLoadedFromFile: boolean;
  lutSize: number;
  lutIntensity: number;
  vignetteStrength: number;
  grainStrength: number;
  enabled: boolean;
  compareActive: boolean;
  compareSplit: number;
  toggleKey: string;
  passOrder: string[];
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(1e-6, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Pure sRGB colour-grading transform used to generate `/luts/urbanverse_grade.cube`
 * AND the immediate synchronous Data3DTexture fallback.
 *
 * Targets (applied after ACES OutputPass tone mapping):
 * - Removes grey veil: darkest 1% anchors cleanly near pure black
 * - Preserves sky detail: soft upper highlight shoulder avoids flat white clipping
 * - Warm highlights WITH strict neutral-white protection so white walls stay white
 * - Slightly cool slate-blue shadows (fading cleanly to neutral at pure black)
 * - Deep, natural foliage greens without neon lime shifts
 */
export function evaluateBalancedGradeRgb(
  inR: number,
  inG: number,
  inB: number
): [number, number, number] {
  let r = clamp01(inR);
  let g = clamp01(inG);
  let b = clamp01(inB);

  // 1. Remove hazy grey veil (clean black toe) + preserve sky highlight separation
  // Subtract a gentle black lift near 0..0.34, tapering cleanly to 0 above 0.42 so
  // midtones and sunlit whites keep natural exposure on phones at full brightness.
  const blackFloor = 0.042;
  const applyToeAndShoulder = (c: number): number => {
    const toeMask = 1.0 - smoothstep(0.06, 0.48, c);
    let out = Math.max(0.0, c - blackFloor * toeMask * (1.0 - c * 0.55));
    // Re-normalize slightly in lower-mids so shadow detail doesn't collapse into mud
    out = out * (1.0 + 0.032 * smoothstep(0.08, 0.35, c) * (1.0 - smoothstep(0.35, 0.72, c)));
    // Mild filmic S-curve contrast centered around mid-grey (subtle, phone-safe)
    const s = out * out * (3.0 - 2.0 * out);
    out = out + (s - out) * 0.14;
    // Soft highlight shoulder above 0.76 to retain bright cloud & sky gradients
    if (out > 0.76) {
      const t = (out - 0.76) / 0.24;
      const shoulder = 0.76 + 0.24 * (1.0 - Math.pow(1.0 - clamp01(t), 1.18)) * 0.94 + 0.24 * 0.06 * t;
      out = Math.min(1.0, shoulder);
    }
    return clamp01(out);
  };

  r = applyToeAndShoulder(r);
  g = applyToeAndShoulder(g);
  b = applyToeAndShoulder(b);

  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const chroma = maxC - minC;

  // 2. Slightly cool shadows (fades to 0 at pure black & above mid-grey)
  const shadowWeight = smoothstep(0.015, 0.09, luma) * (1.0 - smoothstep(0.20, 0.44, luma));
  // Gentle cool slate-blue nudge that stays natural even on dark neutral asphalt
  r -= shadowWeight * 0.016;
  g += shadowWeight * 0.002;
  b += shadowWeight * 0.026;

  // 3. Deep natural greens (isolates foliage greens, excludes cyan sky & greys)
  const greenLead = g - Math.max(r, b);
  if (greenLead > 0.008) {
    // Exclude cyan/aqua water & sky where blue is close to green
    const nonCyan = 1.0 - smoothstep(0.0, 0.14, b - r);
    const greenMask = smoothstep(0.01, 0.16, greenLead) * (0.45 + 0.55 * nonCyan) * (1.0 - smoothstep(0.75, 0.96, luma));
    const gLuma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    // Deepen foliage luminance (~9% richer) + organic emerald/olive balance
    const deepen = 1.0 - 0.10 * greenMask;
    r = r * deepen - 0.012 * greenMask;
    g = g * deepen;
    b = b * deepen - 0.018 * greenMask;
    // Modest natural foliage saturation lift
    const postLuma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const satBoost = 1.0 + 0.14 * greenMask;
    r = postLuma + (r - postLuma) * satBoost;
    g = postLuma + (g - postLuma) * satBoost;
    b = postLuma + (b - postLuma) * satBoost;
    // Keep green lead sane so leaves never turn electric
    if (g > gLuma + 0.34) {
      g = gLuma + 0.34 + (g - (gLuma + 0.34)) * 0.45;
    }
  }

  // 4. Warm highlights WITH strict neutral-white wall protection
  // Pure neutral white walls (low chroma + high luma) MUST remain neutral white, never orange!
  const hiWeight = smoothstep(0.46, 0.72, luma) * (1.0 - smoothstep(0.88, 1.0, luma));
  // Protect both neutral whites AND cool-blue sky from turning muddy orange
  const isNeutral = 1.0 - smoothstep(0.025, 0.16, chroma);
  const isBlueSky = smoothstep(0.02, 0.18, b - r) * smoothstep(0.35, 0.75, b);
  const warmProtect = Math.max(isNeutral, isBlueSky * 0.92);
  // Subtle extra warmth strictly for already-warm sunlit surfaces (golden cloud rims, warm brass, stone)
  const warmBias = smoothstep(-0.02, 0.14, r - b);
  const warmWeight = hiWeight * (1.0 - warmProtect) * (0.45 + 0.55 * warmBias);

  r += warmWeight * 0.032;
  g += warmWeight * 0.009;
  b -= warmWeight * 0.022;

  // Preserve crisp blue sky separation in upper highlights so clouds keep contour
  const skyProtect = isBlueSky * smoothstep(0.45, 0.85, luma);
  b += skyProtect * 0.012;
  r -= skyProtect * 0.006;

  // 5. Phone-safe gentle global vibrancy (keeps neutral greys & whites 100% untouched)
  const finalLuma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const vibSat = 1.0 + 0.05 * (1.0 - smoothstep(0.35, 0.85, chroma));
  r = finalLuma + (r - finalLuma) * vibSat;
  g = finalLuma + (g - finalLuma) * vibSat;
  b = finalLuma + (b - finalLuma) * vibSat;

  return [clamp01(r), clamp01(g), clamp01(b)];
}

/**
 * Generates an Adobe/DaVinci standard `.cube` 3D LUT file string.
 * Ordered with R varying fastest, G middle, B outer (matches THREE.LUTCubeLoader).
 */
export function generateCubeLutText(size = COLOR_GRADE_LUT_SIZE): string {
  const lines: string[] = [
    `TITLE "${COLOR_GRADE_LUT_TITLE}"`,
    `LUT_3D_SIZE ${size}`,
    'DOMAIN_MIN 0.0 0.0 0.0',
    'DOMAIN_MAX 1.0 1.0 1.0',
  ];

  const denom = Math.max(1, size - 1);
  for (let b = 0; b < size; b++) {
    const fb = b / denom;
    for (let g = 0; g < size; g++) {
      const fg = g / denom;
      for (let r = 0; r < size; r++) {
        const fr = r / denom;
        const [or, og, ob] = evaluateBalancedGradeRgb(fr, fg, fb);
        lines.push(`${or.toFixed(6)} ${og.toFixed(6)} ${ob.toFixed(6)}`);
      }
    }
  }

  return `${lines.join('\n')}\n`;
}

/**
 * Builds the matching 3D LUT texture synchronously so frame 1 is already graded
 * before the asynchronous LUTCubeLoader request completes.
 */
export function createBalancedGradeLutTexture(size = COLOR_GRADE_LUT_SIZE): THREE.Data3DTexture {
  const data = new Uint8Array(size * size * size * 4);
  const denom = Math.max(1, size - 1);
  let idx = 0;

  for (let b = 0; b < size; b++) {
    const fb = b / denom;
    for (let g = 0; g < size; g++) {
      const fg = g / denom;
      for (let r = 0; r < size; r++) {
        const fr = r / denom;
        const [or, og, ob] = evaluateBalancedGradeRgb(fr, fg, fb);
        data[idx++] = Math.round(or * 255);
        data[idx++] = Math.round(og * 255);
        data[idx++] = Math.round(ob * 255);
        data[idx++] = 255;
      }
    }
  }

  const tex = new THREE.Data3DTexture(data, size, size, size);
  tex.type = THREE.UnsignedByteType;
  tex.format = THREE.RGBAFormat;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.wrapR = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

const CopyTextureShader = {
  name: 'ColorGradeCopyBeforeShader',
  uniforms: {
    tDiffuse: { value: null },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    varying vec2 vUv;
    void main() {
      gl_FragColor = texture2D(tDiffuse, vUv);
    }
  `,
};

/**
 * Lightweight pass placed between OutputPass and LUTPass.
 * Copies the exact raw OutputPass frame into an offscreen target ONLY when the
 * before/after comparison slider is open (zero cost during normal gameplay).
 */
export class ColorGradeCopyBeforePass extends Pass {
  public target: THREE.WebGLRenderTarget;
  public active = false;
  private quad: FullScreenQuad;
  private material: THREE.ShaderMaterial;

  constructor(width: number, height: number) {
    super();
    this.needsSwap = false;
    this.target = new THREE.WebGLRenderTarget(Math.max(1, width), Math.max(1, height), {
      type: THREE.UnsignedByteType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });
    this.target.texture.name = 'ColorGrade.beforeOutputPass';
    this.material = new THREE.ShaderMaterial(CopyTextureShader);
    this.quad = new FullScreenQuad(this.material);
  }

  public override setSize(width: number, height: number): void {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    if (this.target.width !== w || this.target.height !== h) {
      this.target.setSize(w, h);
    }
  }

  public override render(
    renderer: THREE.WebGLRenderer,
    _writeBuffer: THREE.WebGLRenderTarget,
    readBuffer: THREE.WebGLRenderTarget
  ): void {
    if (!this.active) return;
    const prevTarget = renderer.getRenderTarget();
    const prevAutoClear = renderer.autoClear;
    renderer.autoClear = false;
    this.material.uniforms.tDiffuse.value = readBuffer.texture;
    renderer.setRenderTarget(this.target);
    this.quad.render(renderer);
    renderer.setRenderTarget(prevTarget);
    renderer.autoClear = prevAutoClear;
  }

  public override dispose(): void {
    this.target.dispose();
    this.material.dispose();
    this.quad.dispose();
  }
}

/**
 * Post-LUT finishing pass (light vignette + very fine animated monochrome grain)
 * plus a crisp same-frame Before/After comparison split slider.
 */
export const ColorGradeFinishShader = {
  name: 'ColorGradeFinishShader',
  uniforms: {
    tDiffuse: { value: null },
    tBefore: { value: null },
    uVignette: { value: COLOR_GRADE_VIGNETTE_STRENGTH },
    uGrain: { value: COLOR_GRADE_GRAIN_STRENGTH },
    uTime: { value: 0.0 },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uGradeEnabled: { value: 1.0 },
    uCompareActive: { value: 0.0 },
    uSplitX: { value: COLOR_GRADE_DEFAULT_SPLIT },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform sampler2D tBefore;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uTime;
    uniform vec2 uResolution;
    uniform float uGradeEnabled;
    uniform float uCompareActive;
    uniform float uSplitX;
    varying vec2 vUv;

    // Interleaved gradient noise (finer, less blocky than classic sin-hash grain)
    float fineGrainNoise(vec2 px, float t) {
      vec2 p = px + vec2(fract(t * 7.31) * 173.0, fract(t * 5.17) * 291.0);
      return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
    }

    void main() {
      vec4 afterTex = texture2D(tDiffuse, vUv);
      vec3 col = afterTex.rgb;

      if (uGradeEnabled > 0.5) {
        // Light peripheral vignette (kept gentle so phones at full brightness stay open)
        vec2 aspect = vec2(max(1.0, uResolution.x) / max(1.0, uResolution.y), 1.0);
        vec2 centered = (vUv - 0.5) * mix(vec2(1.0), aspect, 0.35);
        float dist = length(centered);
        float vig = smoothstep(0.46, 0.98, dist);
        col *= 1.0 - vig * uVignette;

        // Very fine monochrome film grain, attenuated in pure blacks & bright sky whites
        float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
        float grainMask = smoothstep(0.02, 0.14, luma) * (1.0 - smoothstep(0.84, 0.99, luma));
        float g1 = fineGrainNoise(gl_FragCoord.xy, uTime);
        float g2 = fineGrainNoise(gl_FragCoord.xy + vec2(17.0, 31.0), uTime * 1.13);
        float n = (g1 + g2 - 1.0); // triangular distribution (smoother, finer grain)
        col += vec3(n * uGrain * (0.45 + 0.55 * grainMask));
      }

      col = clamp(col, 0.0, 1.0);

      if (uCompareActive > 0.5) {
        vec3 beforeCol = texture2D(tBefore, vUv).rgb;
        float pxWidth = 1.0 / max(1.0, uResolution.x);
        float isAfter = step(uSplitX, vUv.x);
        vec3 outCol = mix(beforeCol, col, isAfter);

        // Crisp subtle vertical hairline at split boundary
        float lineDist = abs(vUv.x - uSplitX);
        float lineAlpha = 1.0 - smoothstep(pxWidth * 0.5, pxWidth * 1.6, lineDist);
        outCol = mix(outCol, vec3(0.98, 0.98, 0.99), lineAlpha * 0.85);
        gl_FragColor = vec4(outCol, afterTex.a);
        return;
      }

      gl_FragColor = vec4(col, afterTex.a);
    }
  `,
};

export interface ImageGradeMetrics {
  darkest1PctLuma: number;
  medianLuma: number;
  brightest1PctLuma: number;
}

/** Computes black-point / midtone / highlight luminance percentiles from RGBA8 pixels. */
export function computeImageGradeMetrics(rgba: Uint8Array | Uint8ClampedArray): ImageGradeMetrics {
  const pixelCount = Math.floor(rgba.length / 4);
  if (pixelCount <= 0) {
    return { darkest1PctLuma: 0, medianLuma: 0, brightest1PctLuma: 0 };
  }
  const lumas = new Float32Array(pixelCount);
  for (let i = 0; i < pixelCount; i++) {
    const o = i * 4;
    lumas[i] = (0.2126 * rgba[o] + 0.7152 * rgba[o + 1] + 0.0722 * rgba[o + 2]) / 255;
  }
  lumas.sort();
  const pick = (q: number) => lumas[Math.min(pixelCount - 1, Math.max(0, Math.floor(q * (pixelCount - 1))))];
  return {
    darkest1PctLuma: Number(pick(0.01).toFixed(4)),
    medianLuma: Number(pick(0.5).toFixed(4)),
    brightest1PctLuma: Number(pick(0.99).toFixed(4)),
  };
}
