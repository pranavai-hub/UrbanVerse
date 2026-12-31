import * as THREE from 'three';

/**
 * Procedural botanical leaf-card textures with crisp RGBA alpha cutouts,
 * alpha-to-coverage PBR materials, cutout depth shadow materials, and
 * flat crossed/radial BufferGeometry card builders for palms, broadleaf trees,
 * conifer pine boughs, and shrub/fern undergrowth.
 */

export type FoliageCardKind = 'palm_frond' | 'broadleaf_spray' | 'conifer_bough' | 'fern_shrub';

const _leafTexCache = new Map<FoliageCardKind, THREE.CanvasTexture>();

export interface FoliageCardStats {
  totalPixels: number;
  opaquePixels: number;
  transparentPixels: number;
  edgeAntiAliasPixels: number;
  alphaCoverageRatio: number;
}

function detRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Pure RGBA leaf-card silhouette pixel generator (testable headless in Node).
 * Produces natural botanical alpha cutouts with anti-aliased fringe pixels for alpha-to-coverage.
 */
export function buildLeafCardRgba(
  kind: FoliageCardKind,
  size = 256,
  neutralTintForInstanceColor = false
): Uint8ClampedArray {
  const data = new Uint8ClampedArray(size * size * 4);
  const rand = detRand(
    kind === 'palm_frond'
      ? 104729
      : kind === 'broadleaf_spray'
        ? 224737
        : kind === 'conifer_bough'
          ? 350377
          : 479909
  );

  // Precompute deterministic leaf cluster descriptors for broadleaf/shrub cards
  const leaves: Array<{
    cx: number;
    cy: number;
    rx: number;
    ry: number;
    angle: number;
    shade: number;
    hueShift: number;
  }> = [];

  if (kind === 'broadleaf_spray') {
    const count = 24;
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const angle = t * Math.PI * 2 + (rand() - 0.5) * 0.45;
      const dist = 0.08 + Math.sqrt(rand()) * 0.28;
      leaves.push({
        cx: 0.5 + Math.cos(angle) * dist,
        cy: 0.5 + Math.sin(angle) * dist,
        rx: 0.075 + rand() * 0.055,
        ry: 0.13 + rand() * 0.07,
        angle: angle + Math.PI * 0.5 + (rand() - 0.5) * 0.65,
        shade: 0.72 + rand() * 0.42,
        hueShift: (rand() - 0.5) * 0.14,
      });
    }
  } else if (kind === 'fern_shrub') {
    const count = 18;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const side = i % 2 === 0 ? 1 : -1;
      const y = 0.12 + t * 0.74;
      const env = Math.sin(t * Math.PI);
      leaves.push({
        cx: 0.5 + side * (0.04 + env * 0.13),
        cy: y,
        rx: 0.048 + env * 0.075,
        ry: 0.095 + env * 0.09,
        angle: side * (0.72 + (1 - t) * 0.35),
        shade: 0.74 + t * 0.32 + (rand() - 0.5) * 0.12,
        hueShift: (rand() - 0.5) * 0.1,
      });
    }
  }

  for (let y = 0; y < size; y++) {
    const v = 1 - y / (size - 1); // 0 = base/stem, 1 = tip
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const dx = u - 0.5;
      let alpha = 0;
      let r = 72;
      let g = 148;
      let b = 62;

      if (kind === 'palm_frond') {
        // Tapered pinnate palm frond with central rachis + curved individual leaflets
        const spineCurve = Math.sin(v * Math.PI) * 0.025;
        const sx = dx - spineCurve;
        const absX = Math.abs(sx);
        const envelope = Math.pow(Math.max(0, Math.sin(Math.pow(v, 0.78) * Math.PI)), 0.78);
        const maxWidth = 0.44 * envelope + 0.02;

        // Central rachis stem
        const stemW = 0.022 * (1 - v * 0.72);
        const stemAlpha = Math.max(0, Math.min(1, (stemW - absX) / 0.008));

        // Feathered pinnate leaflets curving gently backward/outward
        const leafletCount = 18;
        const sweptV = v - absX * 0.28;
        const bladeWave = Math.sin(sweptV * leafletCount * Math.PI * 2);
        const insideEnv = sweptV > 0.04 && sweptV < 0.99 && absX < maxWidth;
        let bladeAlpha = 0;
        if (insideEnv) {
          const tipFade = Math.max(0, Math.min(1, (maxWidth - absX) / 0.032));
          const gapCut = (bladeWave + 0.34) * 2.4;
          bladeAlpha = Math.max(0, Math.min(1, gapCut * tipFade));
        }
        alpha = Math.max(stemAlpha, bladeAlpha);

        if (alpha > 0.01) {
          const isStem = stemAlpha > bladeAlpha * 0.9;
          const sunLit = 0.68 + v * 0.34 + (absX / Math.max(0.08, maxWidth)) * 0.16;
          if (isStem) {
            r = Math.min(255, Math.round(138 * sunLit));
            g = Math.min(255, Math.round(166 * sunLit));
            b = Math.min(255, Math.round(78 * sunLit));
          } else {
            r = Math.min(255, Math.round(78 * sunLit));
            g = Math.min(255, Math.round(158 * sunLit));
            b = Math.min(255, Math.round(62 * sunLit));
          }
        }
      } else if (kind === 'conifer_bough') {
        // Pine/conifer needle spray branching off a woody twig
        const absX = Math.abs(dx);
        const envelope =
          Math.pow(Math.max(0, 1 - v * 0.78), 0.58) *
          (0.36 + Math.sin(v * Math.PI * 0.88) * 0.26);
        const stemW = 0.024 * (1 - v * 0.7);
        const stemAlpha = Math.max(0, Math.min(1, (stemW - absX) / 0.008));

        const subBranch = Math.sin((v - absX * 0.62) * 11 * Math.PI * 2);
        const fineNeedle = Math.sin((v - absX * 1.35) * 38 * Math.PI * 2) * 0.35 + 0.65;
        let needleAlpha = 0;
        if (v > 0.03 && v < 0.99 && absX < envelope) {
          const envFade = Math.max(0, Math.min(1, (envelope - absX) / 0.048));
          const innerCore = Math.max(0, 1 - absX / Math.max(0.08, envelope)) * 0.45;
          const tuft = (subBranch * 0.42 + 0.58) * fineNeedle + innerCore;
          needleAlpha = Math.max(0, Math.min(1, (tuft - 0.26) * 2.8 * envFade));
        }
        alpha = Math.max(stemAlpha, needleAlpha);

        if (alpha > 0.01) {
          const shade = 0.64 + v * 0.36 + (absX / Math.max(0.08, envelope)) * 0.18;
          if (stemAlpha > needleAlpha * 0.92) {
            r = Math.min(255, Math.round(112 * shade));
            g = Math.min(255, Math.round(92 * shade));
            b = Math.min(255, Math.round(64 * shade));
          } else {
            r = Math.min(255, Math.round(56 * shade));
            g = Math.min(255, Math.round(124 * shade));
            b = Math.min(255, Math.round(66 * shade));
          }
        }
      } else {
        // Broadleaf spray or fern/shrub cluster built from overlapping pointed oval leaves
        let bestAlpha = 0;
        let bestShade = 0.85;
        let bestHue = 0;
        let vein = 0;

        // Subtle central stem twig for shrub/fern
        if (kind === 'fern_shrub' && v > 0.02 && v < 0.92) {
          const stemA = Math.max(0, Math.min(1, (0.016 * (1 - v * 0.55) - Math.abs(dx)) / 0.006));
          if (stemA > bestAlpha) {
            bestAlpha = stemA;
            bestShade = 0.72;
            bestHue = 0.08;
          }
        }

        for (let i = 0; i < leaves.length; i++) {
          const lf = leaves[i];
          const lx = u - lf.cx;
          const ly = v - lf.cy;
          const ca = Math.cos(-lf.angle);
          const sa = Math.sin(-lf.angle);
          const rx = lx * ca - ly * sa;
          const ry = lx * sa + ly * ca;

          // Tapered leaf shape (narrower tip, fuller base)
          const tipTaper = 1 - Math.max(0, ry / lf.ry) * 0.38;
          const normDist = Math.hypot(rx / (lf.rx * Math.max(0.25, tipTaper)), ry / lf.ry);
          if (normDist < 1.12) {
            const a = Math.max(0, Math.min(1, (1.02 - normDist) / 0.14));
            if (a > bestAlpha) {
              bestAlpha = a;
              bestShade = lf.shade * (0.85 + (1 - normDist) * 0.25);
              bestHue = lf.hueShift;
              vein = Math.exp(-Math.pow(rx / (lf.rx * 0.14), 2)) * 0.22;
            }
          }
        }

        alpha = bestAlpha;
        if (alpha > 0.01) {
          r = Math.min(255, Math.round((86 + bestHue * 120 + vein * 95) * bestShade));
          g = Math.min(255, Math.round((158 + bestHue * 40 + vein * 80) * bestShade));
          b = Math.min(255, Math.round((66 - bestHue * 40 + vein * 40) * bestShade));
        }
      }

      const idx = (y * size + x) * 4;
      if (neutralTintForInstanceColor && alpha > 0.01) {
        // Keep bright luminance variation so InstancedMesh setColorAt preserves species/seasonal hues
        const lum = Math.min(255, Math.round(Math.max(r, g, b) * 1.12 + 42));
        data[idx] = Math.min(255, Math.round(lum * 0.94));
        data[idx + 1] = lum;
        data[idx + 2] = Math.min(255, Math.round(lum * 0.9));
      } else {
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
      }
      data[idx + 3] = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
    }
  }

  return data;
}

/**
 * Pure alpha coverage diagnostic helper for unit tests.
 */
export function inspectLeafCardAlpha(rgba: Uint8ClampedArray): FoliageCardStats {
  const totalPixels = rgba.length / 4;
  let opaquePixels = 0;
  let transparentPixels = 0;
  let edgeAntiAliasPixels = 0;
  for (let i = 0; i < totalPixels; i++) {
    const a = rgba[i * 4 + 3];
    if (a >= 240) opaquePixels++;
    else if (a <= 15) transparentPixels++;
    else edgeAntiAliasPixels++;
  }
  return {
    totalPixels,
    opaquePixels,
    transparentPixels,
    edgeAntiAliasPixels,
    alphaCoverageRatio: totalPixels > 0 ? opaquePixels / totalPixels : 0,
  };
}

/**
 * Generates or retrieves a cached RGBA CanvasTexture leaf card with crisp alpha cutouts.
 */
export function getFoliageLeafCardTexture(
  kind: FoliageCardKind,
  maxAnisotropy = 4,
  neutralTint = false
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const cacheKey = neutralTint ? (`${kind}_neutral` as FoliageCardKind) : kind;
  const existing = _leafTexCache.get(cacheKey);
  if (existing) return existing;

  const size = 256;
  const rgba = buildLeafCardRgba(kind, size, neutralTint);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  img.data.set(rgba);
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = true;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  _leafTexCache.set(cacheKey, tex);
  return tex;
}

/**
 * Creates a PBR foliage material configured with alpha-to-coverage + alphaTest cutout
 * (zero opaque square cards, zero transparent z-sorting glitches, smooth MSAA edges).
 */
export function createAlphaToCoverageLeafMaterial(params: {
  kind: FoliageCardKind;
  colorHex?: number;
  maxAnisotropy?: number;
  neutralTint?: boolean;
  alphaTest?: number;
  roughness?: number;
}): THREE.MeshStandardMaterial {
  const map = getFoliageLeafCardTexture(
    params.kind,
    params.maxAnisotropy ?? 4,
    params.neutralTint ?? false
  );
  const mat = new THREE.MeshStandardMaterial({
    color: params.colorHex ?? 0xffffff,
    ...(map ? { map } : {}),
    alphaTest: params.alphaTest ?? 0.42,
    alphaToCoverage: true,
    transparent: false,
    side: THREE.DoubleSide,
    roughness: params.roughness ?? 0.8,
    metalness: 0.02,
  });
  mat.name = `leaf_card_a2c_${params.kind}`;
  return mat;
}

/**
 * Creates a matching shadow depth material so cast shadows match the alpha-cutout leaf shape.
 */
export function createAlphaCutoutDepthMaterial(
  leafMap: THREE.Texture | null,
  alphaTest = 0.44
): THREE.MeshDepthMaterial {
  return new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    ...(leafMap ? { map: leafMap } : {}),
    alphaTest,
    side: THREE.DoubleSide,
  });
}

function mergeCardGeometries(cards: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let vertCount = 0;
  let indexCount = 0;
  for (const g of cards) {
    vertCount += g.attributes.position.count;
    indexCount += g.index ? g.index.count : g.attributes.position.count;
  }

  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = new Uint32Array(indexCount);

  let vOffset = 0;
  let iOffset = 0;
  for (const g of cards) {
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    positions.set(pos.array as Float32Array, vOffset * 3);
    normals.set(norm.array as Float32Array, vOffset * 3);
    uvs.set(uv.array as Float32Array, vOffset * 2);
    if (g.index) {
      const idxArr = g.index.array;
      for (let k = 0; k < idxArr.length; k++) {
        indices[iOffset + k] = idxArr[k] + vOffset;
      }
      iOffset += idxArr.length;
    } else {
      for (let k = 0; k < pos.count; k++) {
        indices[iOffset + k] = vOffset + k;
      }
      iOffset += pos.count;
    }
    vOffset += pos.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Builds an arched multi-frond flat palm crown from 10 gently curved leaf cards.
 */
export function buildPalmFrondCrownGeometry(
  frondCount = 10,
  frondLength = 3.2,
  frondWidth = 1.45,
  crownY = 6.0
): THREE.BufferGeometry {
  const cards: THREE.BufferGeometry[] = [];
  for (let i = 0; i < frondCount; i++) {
    const yaw = (i / frondCount) * Math.PI * 2 + (i % 2) * 0.14;
    const tier = i % 2 === 0 ? 1 : 0;
    const len = frondLength * (tier === 1 ? 1.0 : 0.86);
    const pitchUp = tier === 1 ? 0.32 : 0.12;
    const droop = tier === 1 ? 1.15 : 1.55;

    const card = new THREE.PlaneGeometry(frondWidth, len, 1, 5);
    const pos = card.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const px = pos.getX(v);
      const py = pos.getY(v) + len * 0.5; // 0..len from stem base to tip
      const t = py / len;
      const archY = t * Math.sin(pitchUp) * len - t * t * droop;
      const outZ = t * Math.cos(pitchUp) * len;
      // Subtle V-fold along frond centerline for sunlit shading across leaflets
      const vFold = Math.abs(px) * 0.16;
      pos.setXYZ(v, px, archY - vFold, outZ);
    }
    card.rotateY(yaw);
    card.translate(0, crownY + (tier === 1 ? 0.16 : -0.05), 0);
    card.computeVertexNormals();
    cards.push(card);
  }
  return mergeCardGeometries(cards);
}

/**
 * Builds an airy deciduous broadleaf canopy from crossed/tilted flat leaf-spray cards.
 */
export function buildBroadleafCardClusterGeometry(
  radius = 2.0,
  centerY = 4.5,
  cardCount = 9
): THREE.BufferGeometry {
  const cards: THREE.BufferGeometry[] = [];
  const rand = detRand(88317);
  for (let i = 0; i < cardCount; i++) {
    const size = radius * (1.28 + rand() * 0.42);
    const card = new THREE.PlaneGeometry(size, size, 1, 1);
    const yaw = (i / cardCount) * Math.PI * 2 + (rand() - 0.5) * 0.4;
    const tilt = i < 3 ? 0.08 + rand() * 0.18 : 0.55 + rand() * 0.65;
    const offsetR = i === 0 ? 0 : radius * (0.28 + rand() * 0.34);
    const offsetY = (rand() - 0.45) * radius * 0.55;

    card.rotateX(tilt);
    card.rotateY(yaw);
    card.translate(
      Math.cos(yaw) * offsetR,
      centerY + offsetY,
      Math.sin(yaw) * offsetR
    );
    card.computeVertexNormals();
    cards.push(card);
  }
  return mergeCardGeometries(cards);
}

/**
 * Builds a conifer/pine crown from tiered radial whorls of flat needle-bough cards.
 */
export function buildConiferBoughCardCrownGeometry(
  baseRadius = 2.5,
  height = 6.8,
  baseY = 2.0
): THREE.BufferGeometry {
  const cards: THREE.BufferGeometry[] = [];
  const tiers = [
    { ratio: 0.0, scale: 1.0, count: 5, droop: 0.32 },
    { ratio: 0.28, scale: 0.84, count: 5, droop: 0.28 },
    { ratio: 0.56, scale: 0.64, count: 4, droop: 0.22 },
    { ratio: 0.8, scale: 0.42, count: 3, droop: 0.15 },
  ];

  for (let tIdx = 0; tIdx < tiers.length; tIdx++) {
    const tier = tiers[tIdx];
    const boughLen = baseRadius * tier.scale;
    const boughW = boughLen * 0.92;
    const y = baseY + tier.ratio * height;
    for (let i = 0; i < tier.count; i++) {
      const yaw = (i / tier.count) * Math.PI * 2 + tIdx * 0.62;
      const card = new THREE.PlaneGeometry(boughW, boughLen, 1, 2);
      const pos = card.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const px = pos.getX(v);
        const py = pos.getY(v) + boughLen * 0.5;
        const u = py / boughLen;
        pos.setXYZ(v, px, -u * u * tier.droop * boughLen, u * boughLen);
      }
      card.rotateY(yaw);
      card.translate(0, y, 0);
      card.computeVertexNormals();
      cards.push(card);
    }
  }
  return mergeCardGeometries(cards);
}

/**
 * Builds a low fern/shrub rosette from intersecting flat alpha-cutout leaf cards.
 */
export function buildLeafRosetteGeometry(
  radius = 0.85,
  height = 0.9,
  cardCount = 5
): THREE.BufferGeometry {
  const cards: THREE.BufferGeometry[] = [];
  for (let i = 0; i < cardCount; i++) {
    const yaw = (i / cardCount) * Math.PI * 2;
    const card = new THREE.PlaneGeometry(radius * 1.15, height, 1, 2);
    const pos = card.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const px = pos.getX(v);
      const py = pos.getY(v) + height * 0.5;
      const t = py / height;
      pos.setXYZ(v, px, py * 0.85, t * t * radius * 0.55);
    }
    card.rotateX(-0.32);
    card.rotateY(yaw);
    card.computeVertexNormals();
    cards.push(card);
  }
  return mergeCardGeometries(cards);
}

export function disposeFoliageLeafCardCache(): void {
  for (const tex of _leafTexCache.values()) {
    tex.dispose();
  }
  _leafTexCache.clear();
}
