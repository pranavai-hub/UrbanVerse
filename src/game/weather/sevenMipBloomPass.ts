import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export const SEVEN_MIP_BLOOM_LEVELS = 7;
export const DEFAULT_BLOOM_THRESHOLD = 1.05;
export const DEFAULT_BLOOM_KNEE = 0.52;
export const DEFAULT_BLOOM_STRENGTH = 0.24;
export const DEFAULT_BLOOM_RADIUS = 0.62;

export interface BloomMipDimension {
  level: number;
  width: number;
  height: number;
}

export interface SevenMipBloomOptions {
  strength?: number;
  radius?: number;
  threshold?: number;
  knee?: number;
  renderTargetType?: THREE.TextureDataType;
}

/**
 * Computes exact half-resolution pyramid dimensions across `levels` sizes
 * (default 7 sizes: 1/2, 1/4, 1/8, 1/16, 1/32, 1/64, 1/128).
 */
export function computeBloomMipSizes(
  baseWidth: number,
  baseHeight: number,
  levels: number = SEVEN_MIP_BLOOM_LEVELS
): BloomMipDimension[] {
  const sizes: BloomMipDimension[] = [];
  let w = Math.max(1, Math.floor(baseWidth / 2));
  let h = Math.max(1, Math.floor(baseHeight / 2));
  for (let i = 0; i < levels; i++) {
    sizes.push({ level: i, width: w, height: h });
    w = Math.max(1, Math.floor(w / 2));
    h = Math.max(1, Math.floor(h / 2));
  }
  return sizes;
}

/**
 * Produces normalized per-level blend weights across the 7 mip levels.
 * Larger radius increases energy in coarser, wider bloom sizes (levels 4..6)
 * while preserving a crisp tight core halo on levels 0..1.
 */
export function computeBloomLevelWeights(
  radius: number,
  levels: number = SEVEN_MIP_BLOOM_LEVELS
): number[] {
  const r = Math.max(0.05, Math.min(1.5, Number.isFinite(radius) ? radius : DEFAULT_BLOOM_RADIUS));
  const raw: number[] = [];
  let sum = 0;
  for (let i = 0; i < levels; i++) {
    const t = levels <= 1 ? 0 : i / (levels - 1);
    // Low radius favors tight inner halo; higher radius lifts broad atmospheric sizes
    const w = (1 - t) * (1.25 - 0.55 * r) + t * (0.28 + 0.85 * r);
    const clamped = Math.max(0.05, w);
    raw.push(clamped);
    sum += clamped;
  }
  return raw.map((w) => w / (sum || 1));
}

const FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Bright-pass prefilter with soft-knee quadratic threshold + Karis anti-firefly average.
 * Keeps ordinary white surfaces (<= 1.0 linear) crisp while letting super-white HDR
 * light sources (like the 18x sun disc and bright clearcoat glints) bloom richly.
 */
const PrefilterShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTexelSize: { value: new THREE.Vector2(1 / 640, 1 / 360) },
    uThreshold: { value: DEFAULT_BLOOM_THRESHOLD },
    uKnee: { value: DEFAULT_BLOOM_KNEE },
    uMaxExtract: { value: 12.0 },
  },
  vertexShader: FULLSCREEN_VERT,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uTexelSize;
    uniform float uThreshold;
    uniform float uKnee;
    uniform float uMaxExtract;
    varying vec2 vUv;

    float luma(vec3 c) {
      return dot(c, vec3(0.2126, 0.7152, 0.0722));
    }

    vec3 karisSample(vec2 uv) {
      vec3 c = max(texture2D(tDiffuse, uv).rgb, vec3(0.0));
      return c / (1.0 + luma(c));
    }

    vec3 softThreshold(vec3 col, float threshold, float knee) {
      float br = max(col.r, max(col.g, col.b));
      float soft = clamp(br - threshold + knee, 0.0, 2.0 * knee);
      soft = (soft * soft) / max(1e-5, 4.0 * knee);
      float contrib = max(soft, br - threshold) / max(br, 1e-5);
      return col * max(contrib, 0.0);
    }

    void main() {
      vec2 o = uTexelSize * 0.5;
      // 4-tap Karis-weighted box filter eliminates sub-pixel specular fireflies
      vec3 s0 = karisSample(vUv + vec2(-o.x, -o.y));
      vec3 s1 = karisSample(vUv + vec2( o.x, -o.y));
      vec3 s2 = karisSample(vUv + vec2(-o.x,  o.y));
      vec3 s3 = karisSample(vUv + vec2( o.x,  o.y));
      vec3 avg = (s0 + s1 + s2 + s3) * 0.25;
      // Invert Karis weight safely for HDR energy recovery
      float avgLuma = min(luma(avg), 0.94);
      vec3 hdr = avg / max(0.06, 1.0 - avgLuma);

      vec3 bright = softThreshold(hdr, uThreshold, uKnee);
      // Soft shoulder caps extreme energy so wide mip 6 stays warm instead of washing the frame white
      float bPeak = max(bright.r, max(bright.g, bright.b));
      if (bPeak > uMaxExtract) {
        bright *= uMaxExtract / bPeak;
      }

      gl_FragColor = vec4(bright, 1.0);
    }
  `,
};

/**
 * 13-tap energy-preserving dual-filter downsample kernel (Jimenez / COD: AW).
 */
const DownsampleShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTexelSize: { value: new THREE.Vector2(1 / 320, 1 / 180) },
  },
  vertexShader: FULLSCREEN_VERT,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uTexelSize;
    varying vec2 vUv;

    void main() {
      vec2 t = uTexelSize;
      vec3 a = texture2D(tDiffuse, vUv + vec2(-2.0 * t.x,  2.0 * t.y)).rgb;
      vec3 b = texture2D(tDiffuse, vUv + vec2( 0.0,        2.0 * t.y)).rgb;
      vec3 c = texture2D(tDiffuse, vUv + vec2( 2.0 * t.x,  2.0 * t.y)).rgb;

      vec3 d = texture2D(tDiffuse, vUv + vec2(-2.0 * t.x,  0.0)).rgb;
      vec3 e = texture2D(tDiffuse, vUv).rgb;
      vec3 f = texture2D(tDiffuse, vUv + vec2( 2.0 * t.x,  0.0)).rgb;

      vec3 g = texture2D(tDiffuse, vUv + vec2(-2.0 * t.x, -2.0 * t.y)).rgb;
      vec3 h = texture2D(tDiffuse, vUv + vec2( 0.0,       -2.0 * t.y)).rgb;
      vec3 i = texture2D(tDiffuse, vUv + vec2( 2.0 * t.x, -2.0 * t.y)).rgb;

      vec3 j = texture2D(tDiffuse, vUv + vec2(-1.0 * t.x,  1.0 * t.y)).rgb;
      vec3 k = texture2D(tDiffuse, vUv + vec2( 1.0 * t.x,  1.0 * t.y)).rgb;
      vec3 l = texture2D(tDiffuse, vUv + vec2(-1.0 * t.x, -1.0 * t.y)).rgb;
      vec3 m = texture2D(tDiffuse, vUv + vec2( 1.0 * t.x, -1.0 * t.y)).rgb;

      vec3 col = e * 0.125;
      col += (a + c + g + i) * 0.03125;
      col += (b + d + f + h) * 0.0625;
      col += (j + k + l + m) * 0.125;

      gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
    }
  `,
};

/**
 * 9-tap separable 3x3 tent filter progressive upsample combining coarser bloom
 * with the matching finer mip level.
 */
const UpsampleShader = {
  uniforms: {
    tLow: { value: null as THREE.Texture | null },
    tHigh: { value: null as THREE.Texture | null },
    uTexelSize: { value: new THREE.Vector2(1 / 160, 1 / 90) },
    uLowWeight: { value: 0.7 },
    uHighWeight: { value: 0.3 },
  },
  vertexShader: FULLSCREEN_VERT,
  fragmentShader: /* glsl */ `
    uniform sampler2D tLow;
    uniform sampler2D tHigh;
    uniform vec2 uTexelSize;
    uniform float uLowWeight;
    uniform float uHighWeight;
    varying vec2 vUv;

    void main() {
      vec2 t = uTexelSize;
      vec3 low = texture2D(tLow, vUv).rgb * 4.0;
      low += texture2D(tLow, vUv + vec2(-t.x,  0.0)).rgb * 2.0;
      low += texture2D(tLow, vUv + vec2( t.x,  0.0)).rgb * 2.0;
      low += texture2D(tLow, vUv + vec2( 0.0, -t.y)).rgb * 2.0;
      low += texture2D(tLow, vUv + vec2( 0.0,  t.y)).rgb * 2.0;
      low += texture2D(tLow, vUv + vec2(-t.x, -t.y)).rgb;
      low += texture2D(tLow, vUv + vec2( t.x, -t.y)).rgb;
      low += texture2D(tLow, vUv + vec2(-t.x,  t.y)).rgb;
      low += texture2D(tLow, vUv + vec2( t.x,  t.y)).rgb;
      low /= 16.0;

      vec3 high = texture2D(tHigh, vUv).rgb;
      gl_FragColor = vec4(low * uLowWeight + high * uHighWeight, 1.0);
    }
  `,
};

const CompositeShader = {
  uniforms: {
    tBase: { value: null as THREE.Texture | null },
    tBloom: { value: null as THREE.Texture | null },
    uStrength: { value: DEFAULT_BLOOM_STRENGTH },
  },
  vertexShader: FULLSCREEN_VERT,
  fragmentShader: /* glsl */ `
    uniform sampler2D tBase;
    uniform sampler2D tBloom;
    uniform float uStrength;
    varying vec2 vUv;

    void main() {
      vec4 base = texture2D(tBase, vUv);
      vec3 bloom = texture2D(tBloom, vUv).rgb;
      gl_FragColor = vec4(base.rgb + bloom * uStrength, base.a);
    }
  `,
};

/**
 * Physically based 7-level HDR Bloom Pass (Karis prefilter + 13-tap downsample
 * pyramid across 7 blur sizes + 9-tap tent upsample + linear HDR composite).
 */
export class SevenMipBloomPass extends Pass {
  public readonly mipCount = SEVEN_MIP_BLOOM_LEVELS;
  public strength: number;
  public radius: number;
  public threshold: number;
  public knee: number;

  private readonly renderTargetType: THREE.TextureDataType;
  private downTargets: THREE.WebGLRenderTarget[] = [];
  private upTargets: THREE.WebGLRenderTarget[] = [];
  private mipDims: BloomMipDimension[] = [];

  private readonly prefilterMat: THREE.ShaderMaterial;
  private readonly downsampleMat: THREE.ShaderMaterial;
  private readonly upsampleMat: THREE.ShaderMaterial;
  private readonly compositeMat: THREE.ShaderMaterial;
  private readonly quad: FullScreenQuad;

  constructor(width: number, height: number, options: SevenMipBloomOptions = {}) {
    super();
    this.strength = options.strength ?? DEFAULT_BLOOM_STRENGTH;
    this.radius = options.radius ?? DEFAULT_BLOOM_RADIUS;
    this.threshold = options.threshold ?? DEFAULT_BLOOM_THRESHOLD;
    this.knee = options.knee ?? DEFAULT_BLOOM_KNEE;
    this.renderTargetType = options.renderTargetType ?? THREE.HalfFloatType;

    this.prefilterMat = new THREE.ShaderMaterial({
      name: 'SevenMipBloom.Prefilter',
      uniforms: THREE.UniformsUtils.clone(PrefilterShader.uniforms),
      vertexShader: PrefilterShader.vertexShader,
      fragmentShader: PrefilterShader.fragmentShader,
      depthTest: false,
      depthWrite: false,
    });
    this.downsampleMat = new THREE.ShaderMaterial({
      name: 'SevenMipBloom.Downsample',
      uniforms: THREE.UniformsUtils.clone(DownsampleShader.uniforms),
      vertexShader: DownsampleShader.vertexShader,
      fragmentShader: DownsampleShader.fragmentShader,
      depthTest: false,
      depthWrite: false,
    });
    this.upsampleMat = new THREE.ShaderMaterial({
      name: 'SevenMipBloom.Upsample',
      uniforms: THREE.UniformsUtils.clone(UpsampleShader.uniforms),
      vertexShader: UpsampleShader.vertexShader,
      fragmentShader: UpsampleShader.fragmentShader,
      depthTest: false,
      depthWrite: false,
    });
    this.compositeMat = new THREE.ShaderMaterial({
      name: 'SevenMipBloom.Composite',
      uniforms: THREE.UniformsUtils.clone(CompositeShader.uniforms),
      vertexShader: CompositeShader.vertexShader,
      fragmentShader: CompositeShader.fragmentShader,
      depthTest: false,
      depthWrite: false,
    });

    this.quad = new FullScreenQuad(this.prefilterMat);
    this.needsSwap = true;
    this.allocateMipTargets(width, height);
  }

  private allocateMipTargets(width: number, height: number): void {
    for (const rt of this.downTargets) rt.dispose();
    for (const rt of this.upTargets) rt.dispose();
    this.downTargets = [];
    this.upTargets = [];

    this.mipDims = computeBloomMipSizes(width, height, this.mipCount);
    const rtOpts: THREE.RenderTargetOptions = {
      type: this.renderTargetType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    };

    for (const dim of this.mipDims) {
      const d = new THREE.WebGLRenderTarget(dim.width, dim.height, rtOpts);
      d.texture.name = `SevenMipBloom.down_${dim.level}`;
      this.downTargets.push(d);

      // Levels 0..5 receive progressive tent upsample results; level 6 starts from downTargets[6]
      if (dim.level < this.mipCount - 1) {
        const u = new THREE.WebGLRenderTarget(dim.width, dim.height, rtOpts);
        u.texture.name = `SevenMipBloom.up_${dim.level}`;
        this.upTargets.push(u);
      }
    }
  }

  public getMipDimensions(): BloomMipDimension[] {
    return this.mipDims.map((d) => ({ ...d }));
  }

  public override setSize(width: number, height: number): void {
    const next = computeBloomMipSizes(width, height, this.mipCount);
    const unchanged =
      next.length === this.mipDims.length &&
      next.every((d, idx) => d.width === this.mipDims[idx].width && d.height === this.mipDims[idx].height);
    if (unchanged) return;
    this.allocateMipTargets(width, height);
  }

  public override render(
    renderer: THREE.WebGLRenderer,
    writeBuffer: THREE.WebGLRenderTarget,
    readBuffer: THREE.WebGLRenderTarget
  ): void {
    if (this.strength <= 0.001) {
      this.compositeMat.uniforms.tBase.value = readBuffer.texture;
      this.compositeMat.uniforms.tBloom.value = this.downTargets[0].texture;
      this.compositeMat.uniforms.uStrength.value = 0.0;
      this.quad.material = this.compositeMat;
      renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
      this.quad.render(renderer);
      return;
    }

    const prevAutoClear = renderer.autoClear;
    renderer.autoClear = false;

    // 1. Bright-pass prefilter with Karis anti-firefly average -> mip 0
    this.prefilterMat.uniforms.tDiffuse.value = readBuffer.texture;
    this.prefilterMat.uniforms.uTexelSize.value.set(
      1 / Math.max(1, readBuffer.width),
      1 / Math.max(1, readBuffer.height)
    );
    this.prefilterMat.uniforms.uThreshold.value = this.threshold;
    this.prefilterMat.uniforms.uKnee.value = this.knee;
    this.quad.material = this.prefilterMat;
    renderer.setRenderTarget(this.downTargets[0]);
    this.quad.render(renderer);

    // 2. 13-tap downsample pyramid across all 7 blur sizes (mip 0 -> mip 6)
    this.quad.material = this.downsampleMat;
    for (let i = 1; i < this.mipCount; i++) {
      const src = this.downTargets[i - 1];
      const dst = this.downTargets[i];
      this.downsampleMat.uniforms.tDiffuse.value = src.texture;
      this.downsampleMat.uniforms.uTexelSize.value.set(
        1 / Math.max(1, src.width),
        1 / Math.max(1, src.height)
      );
      renderer.setRenderTarget(dst);
      this.quad.render(renderer);
    }

    // 3. Progressive 9-tap tent upsample (mip 6 -> mip 0) with radius-shaped weights
    const weights = computeBloomLevelWeights(this.radius, this.mipCount);
    this.quad.material = this.upsampleMat;
    let prevLow: THREE.WebGLRenderTarget = this.downTargets[this.mipCount - 1];
    let accumWeight = weights[this.mipCount - 1];

    for (let i = this.mipCount - 2; i >= 0; i--) {
      const high = this.downTargets[i];
      const dst = this.upTargets[i];
      const levelW = weights[i];
      const total = accumWeight + levelW;

      this.upsampleMat.uniforms.tLow.value = prevLow.texture;
      this.upsampleMat.uniforms.tHigh.value = high.texture;
      this.upsampleMat.uniforms.uTexelSize.value.set(
        1 / Math.max(1, prevLow.width),
        1 / Math.max(1, prevLow.height)
      );
      this.upsampleMat.uniforms.uLowWeight.value = total > 0 ? accumWeight / total : 0.5;
      this.upsampleMat.uniforms.uHighWeight.value = total > 0 ? levelW / total : 0.5;

      renderer.setRenderTarget(dst);
      this.quad.render(renderer);
      prevLow = dst;
      accumWeight = total;
    }

    // 4. Composite 7-size HDR bloom onto linear base scene
    this.compositeMat.uniforms.tBase.value = readBuffer.texture;
    this.compositeMat.uniforms.tBloom.value = prevLow.texture;
    this.compositeMat.uniforms.uStrength.value = this.strength;
    this.quad.material = this.compositeMat;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);

    renderer.autoClear = prevAutoClear;
  }

  public override dispose(): void {
    for (const rt of this.downTargets) rt.dispose();
    for (const rt of this.upTargets) rt.dispose();
    this.downTargets = [];
    this.upTargets = [];
    this.prefilterMat.dispose();
    this.downsampleMat.dispose();
    this.upsampleMat.dispose();
    this.compositeMat.dispose();
    this.quad.dispose();
  }
}
