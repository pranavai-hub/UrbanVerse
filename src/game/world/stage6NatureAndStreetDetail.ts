import * as THREE from 'three';
import { getBarkPbrMaps } from './surfaceNormalMaps';
import {
  buildBroadleafCardClusterGeometry,
  buildConiferBoughCardCrownGeometry,
  createAlphaCutoutDepthMaterial,
  createAlphaToCoverageLeafMaterial,
  getFoliageLeafCardTexture,
} from './foliageLeafCards';

/**
 * STAGE 6 — NATURE, BRANCHING TREES, 60K SWAYING GRASS, STREET DETAIL & PARKS
 *
 * External Asset Credit & Licence:
 *   ez-tree by Daniel Greenheck
 *   MIT Licence — https://github.com/dgreenheck/ez-tree
 *
 * Placement guide when providing external textures:
 *   Place bark/leaf textures in: public/assets/textures/trees/
 *   (e.g. bark_albedo.png, bark_normal.png, leaf_broadleaf.png).
 *   When absent, this module uses our procedural bark normal/albedo maps and
 *   alpha-to-coverage leaf card textures with leaf-shaped shadow depth materials.
 */

export const EZ_TREE_TEXTURE_BASE_URL = '/assets/textures/trees/';
export const STAGE6_GRASS_BLADE_COUNT = 60_000;
export const STAGE6_TREE_SHAPES = ['broadleaf_oak', 'conifer_pine', 'coastal_umbrella'] as const;
export type Stage6TreeShape = (typeof STAGE6_TREE_SHAPES)[number];

export const BAYVIEW_FOUNTAIN_POS = { x: 27.0, y: 0.2, z: 20.5 } as const;
export const STAGE6_LAMP_COORDS: ReadonlyArray<readonly [number, number, number]> = [
  [-10.2, 12.0, Math.PI / 2],
  [10.2, 12.0, -Math.PI / 2],
  [-10.2, -12.0, Math.PI / 2],
  [10.2, -12.0, -Math.PI / 2],
  [-10.2, 26.0, Math.PI / 2],
  [10.2, 26.0, -Math.PI / 2],
  [-66.2, -24.0, Math.PI / 2],
  [-66.2, 18.0, Math.PI / 2],
];

export interface Stage6ObstacleCollider {
  id: string;
  x: number;
  z: number;
  radius: number;
}

export interface Stage6NatureHandle {
  group: THREE.Group;
  treeCount: number;
  treeShapes: Stage6TreeShape[];
  grassBladeCount: number;
  flowerCount: number;
  streetPropCount: number;
  fountainPosition: { x: number; y: number; z: number };
  lampGlowMaterials: THREE.MeshStandardMaterial[];
  setLampGlowFactor: (factor01: number) => void;
  colliders: Stage6ObstacleCollider[];
  update: (elapsedSec: number, dt: number, windStrength?: number) => void;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Checks whether optional external ez-tree textures exist under public/assets/textures/trees/.
 */
export async function probeEzTreeAssets(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return false;
  try {
    const resp = await fetch(`${EZ_TREE_TEXTURE_BASE_URL}bark_albedo.png`, { method: 'HEAD' });
    return resp.ok;
  } catch {
    return false;
  }
}

const _texCache = new Map<string, THREE.CanvasTexture | null>();

function getScratchedRustMetalTexture(): THREE.CanvasTexture | null {
  const key = 'rust_metal';
  if (_texCache.has(key)) return _texCache.get(key)!;
  if (typeof document === 'undefined') {
    _texCache.set(key, null);
    return null;
  }
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const rand = seededRand(6061);
  // Dark painted steel base
  ctx.fillStyle = '#333b44';
  ctx.fillRect(0, 0, 256, 256);
  // Vertical brushed grain
  for (let i = 0; i < 180; i++) {
    const x = rand() * 256;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(180,195,210,0.08)' : 'rgba(15,20,28,0.14)';
    ctx.fillRect(x, 0, 1 + rand() * 2, 256);
  }
  // Fine metallic scratches
  ctx.strokeStyle = 'rgba(203,213,225,0.28)';
  for (let i = 0; i < 42; i++) {
    ctx.lineWidth = 0.6 + rand() * 0.9;
    ctx.beginPath();
    const sx = rand() * 256;
    const sy = rand() * 256;
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + (rand() - 0.5) * 32, sy + (rand() - 0.5) * 18);
    ctx.stroke();
  }
  // Slight rust patches concentrated near bottom & bolts
  for (let i = 0; i < 28; i++) {
    const rx = rand() * 256;
    const ry = 135 + rand() * 121;
    const rr = 6 + rand() * 22;
    const grad = ctx.createRadialGradient(rx, ry, 1, rx, ry, rr);
    grad.addColorStop(0, 'rgba(124,60,30,0.52)');
    grad.addColorStop(0.55, 'rgba(146,74,34,0.26)');
    grad.addColorStop(1, 'rgba(146,74,34,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(rx, ry, rr, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  _texCache.set(key, tex);
  return tex;
}

function getPoolTileTexture(): THREE.CanvasTexture | null {
  const key = 'pool_tile';
  if (_texCache.has(key)) return _texCache.get(key)!;
  if (typeof document === 'undefined') {
    _texCache.set(key, null);
    return null;
  }
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(0, 0, 256, 256);
  const step = 32;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const shade = (x / step + y / step) % 2 === 0 ? '#38bdf8' : '#0284c7';
      ctx.fillStyle = shade;
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.needsUpdate = true;
  _texCache.set(key, tex);
  return tex;
}

/**
 * Builds a branching tree with real multi-limb trunk, bark PBR normal/albedo maps,
 * alpha-to-coverage leaf cards, and leaf-shaped shadow depth material.
 */
function buildBranchingTree(
  shape: Stage6TreeShape,
  scale: number,
  seed: number,
  barkMat: THREE.Material,
  broadleafMat: THREE.Material,
  broadleafDepthMat: THREE.Material,
  coniferMat: THREE.Material,
  coniferDepthMat: THREE.Material,
  broadleafCrownGeo: THREE.BufferGeometry,
  coniferCrownGeo: THREE.BufferGeometry
): THREE.Group {
  const g = new THREE.Group();
  const rand = seededRand(seed);

  if (shape === 'broadleaf_oak') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.36, 3.3, 10), barkMat);
    trunk.position.y = 1.65;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);

    // 5 primary diverging limbs + leaf-card crowns
    const limbCount = 5;
    for (let i = 0; i < limbCount; i++) {
      const ang = (i / limbCount) * Math.PI * 2 + (rand() - 0.5) * 0.4;
      const limbLen = 2.0 + rand() * 0.85;
      const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, limbLen, 7), barkMat);
      limb.position.set(
        Math.cos(ang) * 0.72,
        2.9 + rand() * 0.55,
        Math.sin(ang) * 0.72
      );
      limb.rotation.z = -Math.cos(ang) * 0.68;
      limb.rotation.x = Math.sin(ang) * 0.68;
      limb.castShadow = true;
      g.add(limb);

      const cluster = new THREE.Mesh(broadleafCrownGeo, broadleafMat);
      cluster.customDepthMaterial = broadleafDepthMat;
      cluster.castShadow = true;
      cluster.position.set(
        Math.cos(ang) * 1.45,
        3.95 + rand() * 0.7,
        Math.sin(ang) * 1.45
      );
      const cs = 1.15 + rand() * 0.35;
      cluster.scale.set(cs, cs * 0.9, cs);
      cluster.rotation.y = rand() * Math.PI * 2;
      g.add(cluster);
    }
    const topCrown = new THREE.Mesh(broadleafCrownGeo, broadleafMat);
    topCrown.customDepthMaterial = broadleafDepthMat;
    topCrown.castShadow = true;
    topCrown.position.set(0, 4.95, 0);
    topCrown.scale.set(1.45, 1.25, 1.45);
    g.add(topCrown);
  } else if (shape === 'conifer_pine') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.3, 6.2, 10), barkMat);
    trunk.position.y = 3.1;
    trunk.castShadow = true;
    g.add(trunk);

    // Whorled structural branches peeking beneath alpha-cutout conifer boughs
    for (let tier = 0; tier < 3; tier++) {
      const y = 2.0 + tier * 1.15;
      for (let b = 0; b < 4; b++) {
        const ang = (b / 4) * Math.PI * 2 + tier * 0.55;
        const brLen = 1.35 - tier * 0.25;
        const br = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, brLen, 6), barkMat);
        br.position.set(Math.cos(ang) * brLen * 0.38, y, Math.sin(ang) * brLen * 0.38);
        br.rotation.z = -Math.cos(ang) * 1.18;
        br.rotation.x = Math.sin(ang) * 1.18;
        g.add(br);
      }
    }

    const crown = new THREE.Mesh(coniferCrownGeo, coniferMat);
    crown.customDepthMaterial = coniferDepthMat;
    crown.castShadow = true;
    crown.position.y = 1.65;
    crown.scale.set(1.18, 1.25, 1.18);
    g.add(crown);
  } else {
    // coastal_umbrella: graceful forked multi-stem + wide flat umbrella shade canopy
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 2.2, 9), barkMat);
    base.position.y = 1.1;
    base.castShadow = true;
    g.add(base);

    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + rand() * 0.3;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, 2.6, 7), barkMat);
      stem.position.set(Math.cos(ang) * 0.85, 2.8, Math.sin(ang) * 0.85);
      stem.rotation.z = -Math.cos(ang) * 0.72;
      stem.rotation.x = Math.sin(ang) * 0.72;
      stem.castShadow = true;
      g.add(stem);

      const pad = new THREE.Mesh(broadleafCrownGeo, broadleafMat);
      pad.customDepthMaterial = broadleafDepthMat;
      pad.castShadow = true;
      pad.position.set(Math.cos(ang) * 1.75, 4.15, Math.sin(ang) * 1.75);
      pad.scale.set(1.5, 0.65, 1.5);
      pad.rotation.y = rand() * Math.PI * 2;
      g.add(pad);
    }
    const centerPad = new THREE.Mesh(broadleafCrownGeo, broadleafMat);
    centerPad.customDepthMaterial = broadleafDepthMat;
    centerPad.castShadow = true;
    centerPad.position.set(0, 4.45, 0);
    centerPad.scale.set(1.75, 0.68, 1.75);
    g.add(centerPad);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Generates deterministic placement transforms for ~60,000 swaying grass blades
 * across Bayview Park lawn, house gardens, school lawn, and sandy edge dune tufts.
 */
export function buildGrassBladeInstances(
  totalCount = STAGE6_GRASS_BLADE_COUNT,
  seed = 6102,
  activeBladeCap = totalCount
): { mesh: THREE.InstancedMesh; uniforms: { uTime: { value: number }; uWind: { value: number } } } {
  const rand = seededRand(seed);

  // Tapered triangular 3-vertex grass blade (1 tri per blade)
  const geo = new THREE.BufferGeometry();
  const verts = new Float32Array([
    -0.028, 0.0, 0.0,
    0.028, 0.0, 0.0,
    0.0, 0.34, 0.03,
  ]);
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  geo.computeVertexNormals();

  const uniforms = {
    uTime: { value: 0 },
    uWind: { value: 1.0 },
  };

  // Lightweight Lambert shading with GPU wind sway
  const mat = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uWind = uniforms.uWind;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;
         uniform float uWind;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float tipMask = smoothstep(0.02, 0.34, transformed.y);
         #ifdef USE_INSTANCING
           vec3 instPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
           float sway = sin(uTime * 1.9 + instPos.x * 0.45 + instPos.z * 0.35) * 0.095 * uWind;
           float gust = cos(uTime * 0.85 + instPos.x * 0.14 - instPos.z * 0.18) * 0.05 * uWind;
           transformed.x += (sway + gust) * tipMask;
           transformed.z += gust * 0.7 * tipMask;
         #endif`
      );
  };

  const targetCount = Math.max(1, Math.min(totalCount, activeBladeCap));
  const inst = new THREE.InstancedMesh(geo, mat, targetCount);
  inst.name = 'stage6_swaying_grass_60k';
  inst.frustumCulled = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const grassPalette = [0x2d6a2e, 0x3b8032, 0x4b943a, 0x265c29, 0x5aa142];

  // Weighted patches avoiding the reflection pond & swimming pool
  const pondX = 27.0;
  const pondZ = 20.5;
  const poolMinX = 15.0;
  const poolMaxX = 22.0;
  const poolMinZ = 23.0;
  const poolMaxZ = 27.8;

  let placed = 0;
  let guard = 0;
  while (placed < targetCount && guard < targetCount * 3) {
    guard++;
    const bucket = rand();
    let x = 0;
    let z = 0;
    let y = 0.18;

    if (bucket < 0.72) {
      // Bayview Park green lawn (dense lush turf)
      x = 13.4 + rand() * 25.0;
      z = 10.4 + rand() * 20.2;
      if (Math.hypot(x - pondX, z - pondZ) < 4.55) continue;
      if (x >= poolMinX && x <= poolMaxX && z >= poolMinZ && z <= poolMaxZ) continue;
      y = 0.18;
    } else if (bucket < 0.9) {
      // Stage 5 house front & side gardens
      const gz = rand() < 0.34 ? -26 : rand() < 0.5 ? -13 : 27;
      x = -99.5 + rand() * 13.2;
      z = gz - 5.4 + rand() * 10.8;
      if (Math.abs(x + 93) < 4.0 && Math.abs(z - gz) < 4.1) continue;
      y = 0.12;
    } else {
      // Coastal beach edge dune grass strip
      x = 45.2 + rand() * 9.5;
      z = -48 + rand() * 96;
      y = 0.02;
    }

    dummy.position.set(x, y, z);
    dummy.rotation.set((rand() - 0.5) * 0.2, rand() * Math.PI * 2, (rand() - 0.5) * 0.2);
    const hScale = 0.65 + rand() * 0.95;
    dummy.scale.set(0.85 + rand() * 0.55, hScale, 1);
    dummy.updateMatrix();
    inst.setMatrixAt(placed, dummy.matrix);

    color.setHex(grassPalette[(placed + Math.floor(rand() * 3)) % grassPalette.length]);
    inst.setColorAt(placed, color);
    placed++;
  }
  inst.count = placed;
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  return { mesh: inst, uniforms };
}

/**
 * Builds Stage 6 branching trees, 60k swaying grass, flowers, weathered metal street furniture,
 * spraying park fountain, animated playground (swings, seesaw, roundabout), and tiled swimming pool with swimmers.
 */
export function buildStage6NatureAndStreetDetail(
  maxAnisotropy = 4,
  isSoftwareGl = false
): Stage6NatureHandle {
  const root = new THREE.Group();
  root.name = 'stage6_nature_and_street_detail';
  const colliders: Stage6ObstacleCollider[] = [];
  const lampGlowMaterials: THREE.MeshStandardMaterial[] = [];

  // ── 1. BRANCHING TREES (3 distinct shapes, bark PBR + alphaToCoverage leaf cards) ──
  const barkMaps = getBarkPbrMaps(maxAnisotropy);
  const barkMat = new THREE.MeshStandardMaterial({
    color: barkMaps.albedoMap ? 0x8b7355 : 0x6b4e37,
    map: barkMaps.albedoMap,
    normalMap: barkMaps.normalMap,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughness: 0.94,
  });

  const broadleafTex = getFoliageLeafCardTexture('broadleaf_spray', maxAnisotropy);
  const coniferTex = getFoliageLeafCardTexture('conifer_bough', maxAnisotropy);
  const broadleafMat = createAlphaToCoverageLeafMaterial({
    kind: 'broadleaf_spray',
    colorHex: 0xffffff,
    maxAnisotropy,
    alphaTest: 0.42,
    roughness: 0.78,
  });
  const broadleafDepthMat = createAlphaCutoutDepthMaterial(broadleafTex, 0.42);
  const coniferMat = createAlphaToCoverageLeafMaterial({
    kind: 'conifer_bough',
    colorHex: 0xffffff,
    maxAnisotropy,
    alphaTest: 0.42,
    roughness: 0.82,
  });
  const coniferDepthMat = createAlphaCutoutDepthMaterial(coniferTex, 0.42);

  // Realistic leaf-cluster radius (1.35 m), modest Y lift (0.55 m), 11 crossed cards per limb cluster
  const broadleafCrownGeo = buildBroadleafCardClusterGeometry(1.35, 0.55, 11);
  const coniferCrownGeo = buildConiferBoughCardCrownGeometry(2.1, 5.2, 0.2);

  const treeSpecs: { x: number; z: number; y: number; shape: Stage6TreeShape; scale: number; rotY: number }[] = [
    // Ocean Drive & Bayview Park border
    { x: 15.2, z: 12.2, y: 0.18, shape: 'broadleaf_oak', scale: 1.02, rotY: 0.4 },
    { x: 15.5, z: 18.0, y: 0.18, shape: 'coastal_umbrella', scale: 0.94, rotY: 1.2 },
    { x: 35.8, z: 12.5, y: 0.18, shape: 'conifer_pine', scale: 1.05, rotY: 0.9 },
    { x: 36.2, z: 18.6, y: 0.18, shape: 'broadleaf_oak', scale: 0.88, rotY: 2.1 },
    { x: 21.5, z: 12.4, y: 0.18, shape: 'coastal_umbrella', scale: 0.82, rotY: 2.7 },
    { x: 29.8, z: 29.2, y: 0.18, shape: 'conifer_pine', scale: 0.92, rotY: 0.3 },
    // West sidewalk & market promenade trees (positioned clear of Stage 5 shop signage)
    { x: -12.8, z: -24.8, y: 0.14, shape: 'broadleaf_oak', scale: 0.72, rotY: 1.8 },
    { x: -12.6, z: 11.4, y: 0.14, shape: 'coastal_umbrella', scale: 0.74, rotY: 0.7 },
    { x: -66.8, z: -31.8, y: 0.14, shape: 'broadleaf_oak', scale: 0.85, rotY: 1.1 },
    { x: -66.8, z: 9.8, y: 0.14, shape: 'conifer_pine', scale: 0.88, rotY: 2.4 },
    // House gardens & school courtyard
    { x: -86.5, z: -20.0, y: 0.12, shape: 'broadleaf_oak', scale: 0.9, rotY: 0.5 },
    { x: -86.5, z: 22.8, y: 0.12, shape: 'coastal_umbrella', scale: 0.92, rotY: 1.9 },
  ];

  treeSpecs.forEach((spec, i) => {
    const t = buildBranchingTree(
      spec.shape,
      spec.scale,
      6200 + i * 37,
      barkMat,
      broadleafMat,
      broadleafDepthMat,
      coniferMat,
      coniferDepthMat,
      broadleafCrownGeo,
      coniferCrownGeo
    );
    t.position.set(spec.x, spec.y, spec.z);
    t.rotation.y = spec.rotY;
    root.add(t);
    colliders.push({ id: `s6_tree_${i}`, x: spec.x, z: spec.z, radius: 0.42 * spec.scale });
  });

  // ── 2. ~60,000 INSTANCED SWAYING GRASS BLADES + FLOWERS ────────────────────
  const grass = buildGrassBladeInstances(
    STAGE6_GRASS_BLADE_COUNT,
    6102,
    isSoftwareGl ? 4_500 : STAGE6_GRASS_BLADE_COUNT
  );
  root.add(grass.mesh);

  const flowerCount = 180;
  const flowerGeo = new THREE.SphereGeometry(0.11, 6, 5);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  flowerInst.name = 'stage6_park_flowers';
  const fDummy = new THREE.Object3D();
  const fColor = new THREE.Color();
  const fPalette = [0xf43f5e, 0xfacc15, 0xa855f7, 0xfb923c, 0xfef08a, 0xffffff];
  const fRand = seededRand(6301);
  for (let i = 0; i < flowerCount; i++) {
    const inPark = i < 120;
    const fx = inPark ? 15 + fRand() * 21 : -98 + fRand() * 11;
    const fz = inPark ? 12 + fRand() * 17 : -30 + fRand() * 18;
    const fy = inPark ? 0.3 : 0.25;
    if (inPark && Math.hypot(fx - 27, fz - 20.5) < 4.5) {
      fDummy.position.set(fx + 5.2, fy, fz);
    } else {
      fDummy.position.set(fx, fy, fz);
    }
    fDummy.scale.setScalar(0.75 + fRand() * 0.75);
    fDummy.updateMatrix();
    flowerInst.setMatrixAt(i, fDummy.matrix);
    fColor.setHex(fPalette[i % fPalette.length]);
    flowerInst.setColorAt(i, fColor);
  }
  flowerInst.instanceMatrix.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  root.add(flowerInst);

  // ── 3. WEATHERED METAL STREET FURNITURE (poles, lamps, bins, hydrants, bollards, benches) ──
  const metalTex = getScratchedRustMetalTexture();
  const poleMetalMat = new THREE.MeshStandardMaterial({
    color: metalTex ? 0xffffff : 0x3b424c,
    map: metalTex,
    roughness: 0.62,
    metalness: 0.68,
  });
  const hydrantMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.48, metalness: 0.4 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a348, roughness: 0.32, metalness: 0.85 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a5033, roughness: 0.82 });
  const binMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.56, metalness: 0.45 });
  const bollardBandMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xd97706,
    emissiveIntensity: 0.25,
    roughness: 0.35,
  });

  let streetPropCount = 0;

  // Street lamps along Ocean Drive & West Highway
  const lampCoords = STAGE6_LAMP_COORDS;
  for (let i = 0; i < lampCoords.length; i++) {
    const [lx, lz, yaw] = lampCoords[i];
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0.14, lz);
    lamp.rotation.y = yaw;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.13, 6.0, 10), poleMetalMat);
    pole.position.y = 3.0;
    pole.castShadow = true;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.45, 10), poleMetalMat);
    base.position.y = 0.22;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.35), poleMetalMat);
    arm.position.set(0, 5.95, 0.62);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.56), poleMetalMat);
    head.position.set(0, 5.9, 1.25);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff7ed,
      emissive: 0xffd599,
      emissiveIntensity: 0.35,
      toneMapped: false,
    });
    lampGlowMaterials.push(bulbMat);
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.46), bulbMat);
    diffuser.position.set(0, 5.82, 1.25);
    lamp.add(pole, base, arm, head, diffuser);
    root.add(lamp);
    colliders.push({ id: `s6_lamp_${i}`, x: lx, z: lz, radius: 0.24 });
    streetPropCount++;
  }

  // Litter bins along sidewalks
  for (const [bx, bz] of [
    [-11.2, 10.6],
    [11.2, 10.6],
    [-11.2, -10.8],
    [11.2, -10.8],
    [-67.4, -19.5],
    [-67.4, 21.5],
  ]) {
    const bin = new THREE.Group();
    bin.position.set(bx, 0.14, bz);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.85, 10), binMat);
    body.position.y = 0.42;
    body.castShadow = true;
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      poleMetalMat
    );
    lid.position.y = 0.85;
    bin.add(body, lid);
    root.add(bin);
    streetPropCount++;
  }

  // Red fire hydrants with brass caps
  for (const [hx, hz] of [
    [-9.8, 9.6],
    [9.8, 9.6],
    [-9.8, -9.6],
    [9.8, -9.6],
    [-66.2, -14.0],
  ]) {
    const h = new THREE.Group();
    h.position.set(hx, 0.14, hz);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.68, 10), hydrantMat);
    barrel.position.y = 0.34;
    barrel.castShadow = true;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), hydrantMat);
    cap.position.y = 0.68;
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 6), brassMat);
    nut.position.y = 0.81;
    const nozzleL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 8), brassMat);
    nozzleL.rotation.z = Math.PI / 2;
    nozzleL.position.set(-0.12, 0.48, 0);
    const nozzleR = nozzleL.clone();
    nozzleR.position.x = 0.12;
    h.add(barrel, cap, nut, nozzleL, nozzleR);
    root.add(h);
    colliders.push({ id: `s6_hydrant_${hx}_${hz}`, x: hx, z: hz, radius: 0.22 });
    streetPropCount++;
  }

  // Reflective bollards guarding crosswalk curb corners
  for (const [bx, bz] of [
    [-9.8, 8.2],
    [9.8, 8.2],
    [-9.8, -8.2],
    [9.8, -8.2],
    [-11.0, 8.2],
    [11.0, 8.2],
    [-66.2, -9.0],
    [-66.2, 9.0],
  ]) {
    const bol = new THREE.Group();
    bol.position.set(bx, 0.14, bz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.88, 10), poleMetalMat);
    post.position.y = 0.44;
    post.castShadow = true;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.12, 10), bollardBandMat);
    band.position.y = 0.68;
    bol.add(post, band);
    root.add(bol);
    colliders.push({ id: `s6_bollard_${bx}_${bz}`, x: bx, z: bz, radius: 0.16 });
    streetPropCount++;
  }

  // Slatted wood & iron street benches along West Highway market strip
  for (const [bx, bz] of [
    [-67.6, -22.2],
    [-67.6, 15.6],
  ]) {
    const b = new THREE.Group();
    b.position.set(bx, 0.14, bz);
    b.rotation.y = Math.PI / 2;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.48), woodMat);
    seat.position.y = 0.46;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.42, 0.07), woodMat);
    back.position.set(0, 0.72, -0.2);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.46), poleMetalMat);
    legL.position.set(-0.74, 0.23, 0);
    const legR = legL.clone();
    legR.position.x = 0.74;
    b.add(seat, back, legL, legR);
    root.add(b);
    streetPropCount++;
  }

  // ── 4. BAYVIEW PARK FOUNTAIN SPRAYING WATER (27, 0.19, 20.5) ───────────────
  const fountain = new THREE.Group();
  fountain.name = 'stage6_park_fountain';
  fountain.position.set(BAYVIEW_FOUNTAIN_POS.x, 0.18, BAYVIEW_FOUNTAIN_POS.z);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.8 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.22, 8, 22), stoneMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.22;
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.55, 0.82, 16), stoneMat);
  bowl.position.y = 0.62;
  const upperBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.24, 0.55, 14), stoneMat);
  upperBowl.position.y = 1.32;
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.35, 10), brassMat);
  spout.position.y = 1.72;
  fountain.add(rim, bowl, upperBowl, spout);
  root.add(fountain);
  colliders.push({ id: 's6_fountain', x: BAYVIEW_FOUNTAIN_POS.x, z: BAYVIEW_FOUNTAIN_POS.z, radius: 2.2 });

  // Animated instanced fountain water spray droplets
  const dropCount = 96;
  const dropGeo = new THREE.SphereGeometry(0.055, 5, 5);
  const dropMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.82,
    roughness: 0.1,
  });
  const dropInst = new THREE.InstancedMesh(dropGeo, dropMat, dropCount);
  dropInst.name = 'stage6_fountain_spray';
  const dropDummy = new THREE.Object3D();
  const dropSeeds: { angle: number; phase: number; speed: number; radius: number }[] = [];
  const dRand = seededRand(6400);
  for (let i = 0; i < dropCount; i++) {
    dropSeeds.push({
      angle: (i / dropCount) * Math.PI * 2 + (dRand() - 0.5) * 0.25,
      phase: dRand(),
      speed: 0.72 + dRand() * 0.38,
      radius: 0.9 + dRand() * 0.95,
    });
  }
  root.add(dropInst);

  // ── 5. ANIMATED PLAYGROUND (Moving Swings, Seesaw & Roundabout) ────────────
  const swingFrameMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.44, metalness: 0.45 });
  const chainMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.35 });
  const swingPivots: THREE.Group[] = [];
  for (const sx of [-0.65, 0.65]) {
    const pivot = new THREE.Group();
    pivot.position.set(34.5 + sx, 2.72, 25.5);
    const chainL = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.88, 5), chainMat);
    chainL.position.set(-0.28, -0.94, 0);
    const chainR = chainL.clone();
    chainR.position.x = 0.28;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.06, 0.28), woodMat);
    seat.position.set(0, -1.88, 0);
    pivot.add(chainL, chainR, seat);
    root.add(pivot);
    swingPivots.push(pivot);
  }

  // Animated Seesaw (X: 30.8, Z: 25.5)
  const seesawGroup = new THREE.Group();
  seesawGroup.position.set(30.8, 0.18, 25.5);
  const fulcrum = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.62, 4), swingFrameMat);
  fulcrum.position.y = 0.31;
  fulcrum.rotation.y = Math.PI / 4;
  const seesawBeamPivot = new THREE.Group();
  seesawBeamPivot.position.y = 0.62;
  const plank = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.1, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 })
  );
  const seatA = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.08, 0.38),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 })
  );
  seatA.position.set(-1.35, 0.08, 0);
  const seatB = seatA.clone();
  seatB.position.x = 1.35;
  seesawBeamPivot.add(plank, seatA, seatB);
  seesawGroup.add(fulcrum, seesawBeamPivot);
  root.add(seesawGroup);

  // Animated Spinning Roundabout (X: 25.5, Z: 26.2)
  const roundaboutPivot = new THREE.Group();
  roundaboutPivot.position.set(25.5, 0.28, 26.2);
  const rDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(1.35, 1.35, 0.12, 18),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.25 })
  );
  roundaboutPivot.add(rDeck);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const bar = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.035, 6, 12, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.38, metalness: 0.55 })
    );
    bar.position.set(Math.cos(a) * 0.72, 0.42, Math.sin(a) * 0.72);
    bar.rotation.y = -a + Math.PI / 2;
    roundaboutPivot.add(bar);
  }
  root.add(roundaboutPivot);

  // ── 6. TILED SWIMMING POOL WITH ANIMATED SWIMMERS (X: 18.5, Z: 25.4) ───────
  const poolGroup = new THREE.Group();
  poolGroup.name = 'stage6_swimming_pool';
  poolGroup.position.set(18.5, 0.19, 25.4);
  const tileTex = getPoolTileTexture();
  const tileMat = new THREE.MeshStandardMaterial({
    color: tileTex ? 0xffffff : 0x0284c7,
    map: tileTex,
    roughness: 0.24,
    metalness: 0.08,
  });
  const poolFloor = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.08, 4.2), tileMat);
  poolFloor.position.y = 0.02;
  const copingMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.72 });
  const copeN = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.18, 0.34), copingMat);
  copeN.position.set(0, 0.09, -2.22);
  const copeS = copeN.clone();
  copeS.position.z = 2.22;
  const copeW = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 4.78), copingMat);
  copeW.position.set(-3.42, 0.09, 0);
  const copeE = copeW.clone();
  copeE.position.x = 3.42;

  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.62,
    clearcoat: 1.0,
  });
  const poolWater = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 4.2), waterMat);
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.y = 0.14;
  poolGroup.add(poolFloor, copeN, copeS, copeW, copeE, poolWater);

  // Stainless ladder rails on east side
  for (const lz of [-0.35, 0.35]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.78, 8), chainMat);
    rail.position.set(3.15, 0.34, lz);
    poolGroup.add(rail);
  }

  // Two animated lap swimmers
  const swimmers: {
    group: THREE.Group;
    armL: THREE.Mesh;
    armR: THREE.Mesh;
    laneZ: number;
    dir: 1 | -1;
    speed: number;
    offset: number;
  }[] = [];
  const swimSuitColors = [0xe11d48, 0xfacc15];
  const swimSkinColors = [0xd4a373, 0xa67352];
  for (let i = 0; i < 2; i++) {
    const sg = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: swimSkinColors[i], roughness: 0.65 });
    const suitMat = new THREE.MeshStandardMaterial({ color: swimSuitColors[i], roughness: 0.6 });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.42, 4, 8), suitMat);
    torso.rotation.z = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 8), skinMat);
    head.position.set(0.42, 0.05, 0);
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.44, 6), skinMat);
    armL.position.set(0.18, 0.04, -0.2);
    const armR = armL.clone();
    armR.position.z = 0.2;
    sg.add(torso, head, armL, armR);
    sg.position.set(0, 0.16, i === 0 ? -0.95 : 0.95);
    poolGroup.add(sg);
    swimmers.push({
      group: sg,
      armL,
      armR,
      laneZ: i === 0 ? -0.95 : 0.95,
      dir: i === 0 ? 1 : -1,
      speed: 0.85 + i * 0.22,
      offset: i * 1.9,
    });
  }
  root.add(poolGroup);

  const update = (elapsedSec: number, _dt: number, windStrength = 1.0) => {
    grass.uniforms.uTime.value = elapsedSec;
    grass.uniforms.uWind.value = windStrength;

    // Fountain radial parabolic water spray arcs
    for (let i = 0; i < dropCount; i++) {
      const ds = dropSeeds[i];
      const t = (elapsedSec * ds.speed + ds.phase) % 1;
      const r = t * ds.radius;
      const h = 1.88 + t * 1.55 - t * t * 3.1;
      dropDummy.position.set(
        BAYVIEW_FOUNTAIN_POS.x + Math.cos(ds.angle) * r,
        Math.max(0.28, h),
        BAYVIEW_FOUNTAIN_POS.z + Math.sin(ds.angle) * r
      );
      const sc = 0.65 + (1 - t) * 0.6;
      dropDummy.scale.setScalar(sc);
      dropDummy.updateMatrix();
      dropInst.setMatrixAt(i, dropDummy.matrix);
    }
    dropInst.instanceMatrix.needsUpdate = true;

    // Moving swings, seesaw & roundabout
    if (swingPivots[0]) swingPivots[0].rotation.x = Math.sin(elapsedSec * 2.1) * 0.58;
    if (swingPivots[1]) swingPivots[1].rotation.x = Math.sin(elapsedSec * 2.1 + 1.65) * 0.52;
    seesawBeamPivot.rotation.z = Math.sin(elapsedSec * 1.45) * 0.26;
    roundaboutPivot.rotation.y = elapsedSec * 0.95;

    // Pool shimmer & lap swimmers
    if (tileTex) {
      tileTex.offset.x = (elapsedSec * 0.04) % 1;
    }
    for (const sw of swimmers) {
      const cycle = (elapsedSec * sw.speed + sw.offset) % 10;
      const goingEast = cycle < 5;
      const frac = goingEast ? cycle / 5 : (10 - cycle) / 5;
      const lx = -2.4 + frac * 4.8;
      sw.group.position.set(lx, 0.16, sw.laneZ);
      sw.group.rotation.y = goingEast ? 0 : Math.PI;
      sw.armL.rotation.z = elapsedSec * 4.6;
      sw.armR.rotation.z = elapsedSec * 4.6 + Math.PI;
    }
  };
  update(0, 0.016, 1.0);

  return {
    group: root,
    treeCount: treeSpecs.length,
    treeShapes: [...STAGE6_TREE_SHAPES],
    grassBladeCount: grass.mesh.count,
    flowerCount,
    streetPropCount,
    fountainPosition: { ...BAYVIEW_FOUNTAIN_POS },
    lampGlowMaterials,
    setLampGlowFactor: (factor01: number) => {
      const f = Math.max(0, Math.min(1, Number.isFinite(factor01) ? factor01 : 0));
      const em = 0.08 + f * 2.15;
      for (const m of lampGlowMaterials) {
        m.emissiveIntensity = em;
      }
    },
    colliders,
    update,
    dispose: () => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) m?.dispose();
        }
      });
    },
  };
}
