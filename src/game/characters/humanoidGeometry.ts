import * as THREE from 'three';
import {
  HumanBodyProportions,
  HumanoidBoneName,
  HumanoidSkeletonInstance,
} from './humanoidSkeleton';

import {
  deriveProceduralFacialStructure,
  EXTENDED_FACIAL_MORPH_NAMES,
  ExtendedFacialMorphName,
} from './facialRealismPhase86';
import { computeNaturalSkinMaterialCalibration } from './bodyAnatomyPhase87';
import { ExtendedHairStyleId } from './hairPhysicsPhase88';
import { getClothesNormalMap } from '../world/surfaceNormalMaps';

export type UpperGarmentStyle =
  | 'bomber_jacket'
  | 'tailored_blazer'
  | 'hoodie_parka'
  | 'shirt_collar'
  | 'tshirt_casual'
  | 'work_vest'
  | 'uniform_tunic'
  | 'sweater_knit'
  | 'long_coat'
  | 'raincoat'
  | 'sportswear_track';

export type LowerGarmentStyle =
  | 'tailored_trousers'
  | 'slim_jeans'
  | 'cargo_work_pants'
  | 'chinos'
  | 'athletic_shorts'
  | 'formal_pants';

export type FootwearStyle =
  | 'sneakers'
  | 'dress_shoes'
  | 'work_boots'
  | 'coastal_loafers'
  | 'sandals'
  | 'sports_shoes';

export type HairStyleId = ExtendedHairStyleId;

export type FacialHairId = 'none' | 'light_stubble' | 'trimmed_beard' | 'mustache';

export type CharacterAccessoryId =
  | 'none'
  | 'sunglasses'
  | 'reading_glasses'
  | 'safety_hardhat'
  | 'police_cap'
  | 'id_badge'
  | 'shoulder_bag'
  | 'blueprint_tube'
  | 'stethoscope'
  | 'watch'
  | 'baseball_cap'
  | 'belt_utility'
  | 'backpack'
  | 'knit_scarf'
  | 'necklace_pendant'
  | 'driving_gloves';

export interface CharacterOutfitConfig {
  upperStyle: UpperGarmentStyle;
  lowerStyle: LowerGarmentStyle;
  footwearStyle: FootwearStyle;
  upperColorHex: number;
  upperAccentHex: number;
  innerShirtHex: number;
  lowerColorHex: number;
  shoeColorHex: number;
  showUVBackEmblem?: boolean;
  accessory?: CharacterAccessoryId;
}

export interface HumanAppearanceSpec {
  id: string;
  isFemale: boolean;
  proportions: HumanBodyProportions;
  skinToneHex: number;
  hairColorHex: number;
  eyeColorHex: number;
  hairStyle: HairStyleId;
  facialHair: FacialHairId;
  jawWidth: number; // -0.15 .. +0.18
  cheekFullness: number; // -0.12 .. +0.18
  noseLength: number; // -0.15 .. +0.18
  lipFullness: number; // -0.10 .. +0.20
  browStrength: number; // -0.10 .. +0.20
  outfit: CharacterOutfitConfig;
  detailLevel?: 'hero' | 'npc_full';
}

export interface CharacterMeshAssembly {
  rootGroup: THREE.Group;
  bodyMesh: THREE.SkinnedMesh;
  headMesh: THREE.SkinnedMesh;
  eyesMesh: THREE.SkinnedMesh;
  upperGarmentMesh: THREE.SkinnedMesh;
  lowerGarmentMesh: THREE.SkinnedMesh;
  footwearMesh: THREE.SkinnedMesh;
  hairMesh: THREE.SkinnedMesh;
  hairDynamicPivot: THREE.Group;
  eyebrowsMesh: THREE.SkinnedMesh;
  facialHairMesh: THREE.SkinnedMesh | null;
  accessoryGroup: THREE.Group;
  uvEmblemMesh: THREE.SkinnedMesh | null;
  skinMaterial: THREE.MeshStandardMaterial;
  upperMaterial: THREE.MeshStandardMaterial;
  upperAccentMaterial: THREE.MeshStandardMaterial;
  lowerMaterial: THREE.MeshStandardMaterial;
  shoeMaterial: THREE.MeshStandardMaterial;
  hairMaterial: THREE.MeshStandardMaterial;
  applyOutfit: (outfit: CharacterOutfitConfig, skeletonInst: HumanoidSkeletonInstance) => void;
  applyHairAndAppearance: (
    patch: { hairStyle?: HairStyleId; hairColorHex?: number },
    skeletonInst: HumanoidSkeletonInstance
  ) => void;
  setExpressionWeights: (weights: Partial<Record<FacialMorphName, number>>) => void;
  dispose: () => void;
}

export const FACIAL_MORPH_NAMES = EXTENDED_FACIAL_MORPH_NAMES;

export type FacialMorphName = ExtendedFacialMorphName;

// Shared procedural textures so we never allocate duplicate CanvasTextures across 100 NPCs
const textureCache = new Map<string, THREE.CanvasTexture>();

function getOrCreateCanvasTexture(
  key: string,
  size: number,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  srgb = true
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const cached = textureCache.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

function getSkinMicroTexture(): THREE.CanvasTexture | null {
  return getOrCreateCanvasTexture('skin_micro_detail_v1', 128, (ctx, s) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, s, s);
    // Subtle natural pore/tonal variation (high-frequency low-contrast so base tint stays clean)
    for (let i = 0; i < 900; i++) {
      const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const y = (Math.cos(i * 78.233) * 23421.631) % 1;
      const px = Math.abs(x) * s;
      const py = Math.abs(y) * s;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(210,165,145,0.08)' : 'rgba(255,248,242,0.08)';
      ctx.fillRect(px, py, 2, 2);
    }
  });
}

function getFabricWeaveTexture(kind: 'jacket' | 'denim' | 'suit'): THREE.CanvasTexture | null {
  return getOrCreateCanvasTexture(`fabric_weave_${kind}`, 128, (ctx, s) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = kind === 'denim' ? 'rgba(15,23,42,0.14)' : 'rgba(30,41,59,0.09)';
    const step = kind === 'suit' ? 4 : 6;
    for (let y = 0; y < s; y += step) {
      for (let x = 0; x < s; x += step) {
        if (((x + y) / step) % 2 === 0) {
          ctx.fillRect(x, y, step * 0.55, step * 0.55);
        }
      }
    }
    if (kind === 'jacket') {
      // Subtle quilted stitch seams
      ctx.strokeStyle = 'rgba(15,23,42,0.12)';
      ctx.lineWidth = 2;
      for (let y = 32; y < s; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(s, y);
        ctx.stroke();
      }
    }
  });
}

function getIrisTexture(eyeColorHex: number): THREE.CanvasTexture | null {
  const hexKey = eyeColorHex.toString(16).padStart(6, '0');
  return getOrCreateCanvasTexture(`iris_v3_${hexKey}`, 128, (ctx, s) => {
    // Crisp sclera white with subtle upper eyelid shadow
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(148,163,184,0.22)';
    ctx.fillRect(0, 0, s, s * 0.2);

    const cx = s * 0.5;
    const cy = s * 0.52;
    const irisGrad = ctx.createRadialGradient(cx, cy, s * 0.09, cx, cy, s * 0.34);
    const col = new THREE.Color(eyeColorHex);
    const r = Math.round(col.r * 255);
    const g = Math.round(col.g * 255);
    const b = Math.round(col.b * 255);
    irisGrad.addColorStop(0, `rgb(${Math.min(255, r + 55)},${Math.min(255, g + 55)},${Math.min(255, b + 55)})`);
    irisGrad.addColorStop(0.68, `rgb(${r},${g},${b})`);
    irisGrad.addColorStop(1, `rgb(${Math.max(0, r - 85)},${Math.max(0, g - 85)},${Math.max(0, b - 85)})`);
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.34, 0, Math.PI * 2);
    ctx.fill();

    // Pupil + crisp specular catchlight
    ctx.fillStyle = '#050811';
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.165, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.beginPath();
    ctx.arc(cx - s * 0.08, cy - s * 0.08, s * 0.058, 0, Math.PI * 2);
    ctx.fill();
  });
}

function getHairStrandTexture(): THREE.CanvasTexture | null {
  return getOrCreateCanvasTexture('hair_strands_v1', 128, (ctx, s) => {
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 3) {
      ctx.fillStyle = x % 6 === 0 ? 'rgba(15,23,42,0.18)' : 'rgba(255,255,255,0.12)';
      ctx.fillRect(x, 0, 1.5, s);
    }
  });
}

function getUVEmblemTexture(): THREE.CanvasTexture | null {
  return getOrCreateCanvasTexture('phoenix_uv_emblem_v2', 256, (ctx, s) => {
    ctx.fillStyle = '#0b1221';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, s - 28, s - 28);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 104px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('UV', s * 0.5, s * 0.45);
    ctx.fillStyle = '#a855f7';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('URBANVERSE', s * 0.5, s * 0.78);
  });
}

interface SkinnedVertexBuilder {
  positions: number[];
  uvs: number[];
  colors: number[];
  hasColors: boolean;
  indices: number[];
  skinIndices: number[];
  skinWeights: number[];
  boneMap: Record<HumanoidBoneName, number>;
}

function createBuilder(skeletonInst: HumanoidSkeletonInstance, withColors = false): SkinnedVertexBuilder {
  return {
    positions: [],
    uvs: [],
    colors: [],
    hasColors: withColors,
    indices: [],
    skinIndices: [],
    skinWeights: [],
    boneMap: skeletonInst.boneIndexMap,
  };
}

function addWeightedVertex(
  b: SkinnedVertexBuilder,
  x: number,
  y: number,
  z: number,
  u: number,
  v: number,
  weights: Array<[HumanoidBoneName, number]>,
  color?: [number, number, number]
): number {
  const idx = b.positions.length / 3;
  b.positions.push(x, y, z);
  b.uvs.push(u, v);
  if (b.hasColors) {
    b.colors.push(color?.[0] ?? 1, color?.[1] ?? 1, color?.[2] ?? 1);
  }

  let total = 0;
  const entries: Array<[number, number]> = [];
  for (let i = 0; i < Math.min(4, weights.length); i++) {
    const [bName, w] = weights[i];
    if (w > 0) {
      entries.push([b.boneMap[bName], w]);
      total += w;
    }
  }
  if (total <= 0) {
    entries.push([0, 1]);
    total = 1;
  }
  for (let i = 0; i < 4; i++) {
    if (i < entries.length) {
      b.skinIndices.push(entries[i][0]);
      b.skinWeights.push(entries[i][1] / total);
    } else {
      b.skinIndices.push(0);
      b.skinWeights.push(0);
    }
  }
  return idx;
}

interface LoftRingSpec {
  y: number;
  rx: number;
  rz: number;
  zOffset?: number;
  xOffset?: number;
  pinchFront?: number;
  pinchBack?: number;
  bustFront?: number;
  gluteBack?: number;
  weights: Array<[HumanoidBoneName, number]>;
}

/**
 * Lofts a closed anatomical tubular mesh from cross-sectional rings with smooth bone skinning.
 */
function loftSkinnedRings(
  b: SkinnedVertexBuilder,
  rings: LoftRingSpec[],
  radialSegs: number,
  capBottom = true,
  capTop = true
) {
  const ringStarts: number[] = [];
  for (let r = 0; r < rings.length; r++) {
    const spec = rings[r];
    const startIdx = b.positions.length / 3;
    ringStarts.push(startIdx);
    const vCoord = r / Math.max(1, rings.length - 1);

    for (let s = 0; s <= radialSegs; s++) {
      const theta = (s / radialSegs) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      let localX = cosT * spec.rx + (spec.xOffset ?? 0);
      let localZ = sinT * spec.rz + (spec.zOffset ?? 0);

      // Sculpt pectoral/bust front & spinal/glute back contours
      if (sinT > 0 && spec.bustFront) {
        const chestLobe = Math.pow(Math.abs(cosT), 0.65) * Math.sin(Math.abs(cosT) * Math.PI);
        localZ += sinT * spec.bustFront * (0.55 + chestLobe * 0.45);
      }
      if (sinT > 0 && spec.pinchFront) {
        localZ += sinT * spec.pinchFront;
      }
      if (sinT < 0 && spec.gluteBack) {
        const cheek = 0.55 + 0.45 * Math.sin(Math.abs(cosT) * Math.PI);
        localZ -= -sinT * spec.gluteBack * cheek;
      }
      if (sinT < 0 && spec.pinchBack) {
        // Subtle spinal furrow along the center back
        const spineGroove = Math.exp(-cosT * cosT * 10) * 0.008;
        localZ -= -sinT * spec.pinchBack - spineGroove;
      }

      // Slight squaring at shoulders/ribcage without blocky edges
      localX *= 1 + 0.03 * Math.cos(theta * 2);

      addWeightedVertex(
        b,
        localX,
        spec.y,
        localZ,
        s / radialSegs,
        vCoord,
        spec.weights
      );
    }
  }

  const isAscending = rings.length < 2 || rings[rings.length - 1].y >= rings[0].y;

  for (let r = 0; r < rings.length - 1; r++) {
    const rowA = ringStarts[r];
    const rowB = ringStarts[r + 1];
    for (let s = 0; s < radialSegs; s++) {
      const a = rowA + s;
      const bIdx = rowA + s + 1;
      const c = rowB + s;
      const d = rowB + s + 1;
      if (isAscending) {
        b.indices.push(a, d, bIdx);
        b.indices.push(a, c, d);
      } else {
        b.indices.push(a, bIdx, d);
        b.indices.push(a, d, c);
      }
    }
  }

  if (capBottom && rings.length > 0) {
    const first = rings[0];
    const centerIdx = addWeightedVertex(
      b,
      first.xOffset ?? 0,
      first.y,
      first.zOffset ?? 0,
      0.5,
      0,
      first.weights
    );
    const row0 = ringStarts[0];
    for (let s = 0; s < radialSegs; s++) {
      if (isAscending) {
        b.indices.push(centerIdx, row0 + s, row0 + s + 1);
      } else {
        b.indices.push(centerIdx, row0 + s + 1, row0 + s);
      }
    }
  }
  if (capTop && rings.length > 0) {
    const last = rings[rings.length - 1];
    const centerIdx = addWeightedVertex(
      b,
      last.xOffset ?? 0,
      last.y,
      last.zOffset ?? 0,
      0.5,
      1,
      last.weights
    );
    const rowTop = ringStarts[rings.length - 1];
    for (let s = 0; s < radialSegs; s++) {
      if (isAscending) {
        b.indices.push(centerIdx, rowTop + s + 1, rowTop + s);
      } else {
        b.indices.push(centerIdx, rowTop + s, rowTop + s + 1);
      }
    }
  }
}

/**
 * Lofts a closed anatomical capsule limb between bone origin and end along a right-handed
 * orthonormal basis (U, V, T) so arms, legs, sleeves, trousers, shoulders & eyebrows always
 * have crisp circular cross-sections and outward-facing surface normals in any direction.
 */
function addAnatomicalLimb(
  b: SkinnedVertexBuilder,
  origin: THREE.Vector3,
  end: THREE.Vector3,
  radii: number[],
  weights: Array<Array<[HumanoidBoneName, number]>>,
  radialSegs: number,
  ellipticityZ = 1.0
) {
  const dir = new THREE.Vector3().subVectors(end, origin);
  const len = dir.length();
  const T = len > 1e-5 ? dir.clone().divideScalar(len) : new THREE.Vector3(0, -1, 0);
  const ref = Math.abs(T.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
  const U = new THREE.Vector3().crossVectors(ref, T).normalize();
  const V = new THREE.Vector3().crossVectors(T, U).normalize();

  const ringStarts: number[] = [];
  for (let i = 0; i < radii.length; i++) {
    const t = i / Math.max(1, radii.length - 1);
    const center = origin.clone().addScaledVector(dir, t);
    const rx = radii[i];
    const rv = radii[i] * ellipticityZ;
    const w = weights[Math.min(i, weights.length - 1)];
    const startIdx = b.positions.length / 3;
    ringStarts.push(startIdx);

    for (let s = 0; s <= radialSegs; s++) {
      const theta = (s / radialSegs) * Math.PI * 2;
      const cT = Math.cos(theta) * rx;
      const sT = Math.sin(theta) * rv;
      const px = center.x + U.x * cT + V.x * sT;
      const py = center.y + U.y * cT + V.y * sT;
      const pz = center.z + U.z * cT + V.z * sT;
      addWeightedVertex(b, px, py, pz, s / radialSegs, t, w);
    }
  }

  for (let r = 0; r < radii.length - 1; r++) {
    const rowA = ringStarts[r];
    const rowB = ringStarts[r + 1];
    for (let s = 0; s < radialSegs; s++) {
      const a = rowA + s;
      const bIdx = rowA + s + 1;
      const c = rowB + s;
      const d = rowB + s + 1;
      b.indices.push(a, bIdx, d);
      b.indices.push(a, d, c);
    }
  }

  if (radii.length > 0) {
    const botCenter = addWeightedVertex(b, origin.x, origin.y, origin.z, 0.5, 0, weights[0]);
    const row0 = ringStarts[0];
    for (let s = 0; s < radialSegs; s++) {
      b.indices.push(botCenter, row0 + s + 1, row0 + s);
    }
    const topCenter = addWeightedVertex(
      b,
      end.x,
      end.y,
      end.z,
      0.5,
      1,
      weights[Math.min(radii.length - 1, weights.length - 1)]
    );
    const rowTop = ringStarts[radii.length - 1];
    for (let s = 0; s < radialSegs; s++) {
      b.indices.push(topCenter, rowTop + s, rowTop + s + 1);
    }
  }
}

/**
 * Adds a sculpted 5-fingered hand & articulated phalanges bound to LeftHand/RightHand & 10 finger bones.
 */
function addSculptedHand(
  b: SkinnedVertexBuilder,
  skeletonInst: HumanoidSkeletonInstance,
  side: 1 | -1,
  wristWorld: THREE.Vector3,
  handScale: number,
  radialSegs: number
) {
  const prefix = side === 1 ? 'Left' : 'Right';
  const handBone = `${prefix}Hand` as HumanoidBoneName;
  const fArmBone = `${prefix}Forearm` as HumanoidBoneName;

  // Palm sculpted loft from wrist to knuckles
  loftSkinnedRings(
    b,
    [
      {
        y: wristWorld.y,
        xOffset: wristWorld.x,
        zOffset: wristWorld.z,
        rx: 0.021 * handScale,
        rz: 0.032 * handScale,
        weights: [
          [fArmBone, 0.35],
          [handBone, 0.65],
        ],
      },
      {
        y: wristWorld.y - 0.042 * handScale,
        xOffset: wristWorld.x,
        zOffset: wristWorld.z + 0.005 * handScale,
        rx: 0.017 * handScale,
        rz: 0.041 * handScale,
        weights: [[handBone, 1]],
      },
      {
        y: wristWorld.y - 0.082 * handScale,
        xOffset: wristWorld.x,
        zOffset: wristWorld.z + 0.002 * handScale,
        rx: 0.014 * handScale,
        rz: 0.038 * handScale,
        weights: [[handBone, 1]],
      },
    ],
    Math.max(8, radialSegs - 2),
    true,
    true
  );

  // Thumb + 4 Fingers with articulated 2-bone skin weighting
  const tBone1 = `${prefix}Thumb1` as HumanoidBoneName;
  const tBone2 = `${prefix}Thumb2` as HumanoidBoneName;
  const tOrigin = new THREE.Vector3(
    wristWorld.x + side * 0.006 * handScale,
    wristWorld.y - 0.028 * handScale,
    wristWorld.z + 0.033 * handScale
  );
  const tEnd = new THREE.Vector3(
    tOrigin.x + side * 0.014 * handScale,
    tOrigin.y - 0.052 * handScale,
    tOrigin.z + 0.032 * handScale
  );
  addAnatomicalLimb(
    b,
    tOrigin,
    tEnd,
    [0.0105 * handScale, 0.009 * handScale, 0.0072 * handScale],
    [
      [
        [handBone, 0.25],
        [tBone1, 0.75],
      ],
      [
        [tBone1, 0.45],
        [tBone2, 0.55],
      ],
      [[tBone2, 1]],
    ],
    6
  );

  const fingers: Array<{
    name: 'Index' | 'Middle' | 'Ring' | 'Pinky';
    zOff: number;
    len: number;
    r: number;
  }> = [
    { name: 'Index', zOff: 0.025, len: 0.062, r: 0.0085 },
    { name: 'Middle', zOff: 0.008, len: 0.068, r: 0.0088 },
    { name: 'Ring', zOff: -0.009, len: 0.062, r: 0.0083 },
    { name: 'Pinky', zOff: -0.024, len: 0.049, r: 0.0072 },
  ];

  for (const f of fingers) {
    const f1 = `${prefix}${f.name}1` as HumanoidBoneName;
    const f2 = `${prefix}${f.name}2` as HumanoidBoneName;
    const origin = new THREE.Vector3(
      wristWorld.x - side * 0.002 * handScale,
      wristWorld.y - 0.079 * handScale,
      wristWorld.z + f.zOff * handScale
    );
    const tip = new THREE.Vector3(
      origin.x - side * 0.004 * handScale,
      origin.y - f.len * handScale,
      origin.z
    );
    addAnatomicalLimb(
      b,
      origin,
      tip,
      [f.r * handScale, f.r * 0.88 * handScale, f.r * 0.68 * handScale],
      [
        [
          [handBone, 0.2],
          [f1, 0.8],
        ],
        [
          [f1, 0.45],
          [f2, 0.55],
        ],
        [[f2, 1]],
      ],
      6
    );
  }
  void skeletonInst;
}

/**
 * Adds a sculpted anatomical foot + heel + arch + 5 articulated toes weighted to Foot & ToeBase.
 */
function addSculptedFootWithToes(
  b: SkinnedVertexBuilder,
  side: 1 | -1,
  ankleWorld: THREE.Vector3,
  footScale: number
) {
  const prefix = side === 1 ? 'Left' : 'Right';
  const shinBone = `${prefix}Shin` as HumanoidBoneName;
  const footBone = `${prefix}Foot` as HumanoidBoneName;
  const toeBone = `${prefix}ToeBase` as HumanoidBoneName;

  // Foot arch/heel loft along Z (from heel Z=-0.055 to ball of foot Z=+0.115)
  const heelY = Math.max(0.028, ankleWorld.y - 0.036 * footScale);
  const soleCenterY = Math.max(0.026, ankleWorld.y - 0.046 * footScale);
  const footProfileZ = [
    { z: -0.052 * footScale, y: heelY + 0.015, rx: 0.031 * footScale, ry: 0.034 * footScale, w: [[shinBone, 0.2], [footBone, 0.8]] as Array<[HumanoidBoneName, number]> },
    { z: 0.0, y: heelY, rx: 0.038 * footScale, ry: 0.041 * footScale, w: [[footBone, 1]] as Array<[HumanoidBoneName, number]> },
    { z: 0.065 * footScale, y: soleCenterY + 0.004, rx: 0.041 * footScale, ry: 0.031 * footScale, w: [[footBone, 0.85], [toeBone, 0.15]] as Array<[HumanoidBoneName, number]> },
    { z: 0.12 * footScale, y: soleCenterY - 0.002, rx: 0.044 * footScale, ry: 0.022 * footScale, w: [[footBone, 0.45], [toeBone, 0.55]] as Array<[HumanoidBoneName, number]> },
  ];

  const radial = 10;
  const ringStarts: number[] = [];
  for (let r = 0; r < footProfileZ.length; r++) {
    const p = footProfileZ[r];
    ringStarts.push(b.positions.length / 3);
    for (let s = 0; s <= radial; s++) {
      const th = (s / radial) * Math.PI * 2;
      const vx = ankleWorld.x + Math.cos(th) * p.rx;
      const vy = Math.max(0.002, p.y + Math.sin(th) * p.ry);
      const vz = ankleWorld.z + p.z;
      addWeightedVertex(b, vx, vy, vz, s / radial, r / 3, p.w);
    }
  }
  const stride = radial + 1;
  for (let r = 0; r < footProfileZ.length - 1; r++) {
    const a0 = ringStarts[r];
    const b0 = ringStarts[r + 1];
    for (let s = 0; s < radial; s++) {
      b.indices.push(a0 + s, b0 + s + 1, b0 + s);
      b.indices.push(a0 + s, a0 + s + 1, b0 + s + 1);
    }
  }
  // Cap back of heel
  const heelCenter = addWeightedVertex(b, ankleWorld.x, heelY + 0.015, ankleWorld.z - 0.056 * footScale, 0.5, 0, [[footBone, 1]]);
  for (let s = 0; s < radial; s++) {
    b.indices.push(heelCenter, ringStarts[0] + s + 1, ringStarts[0] + s);
  }
  // Cap front ball
  const ballCenter = addWeightedVertex(b, ankleWorld.x, soleCenterY - 0.002, ankleWorld.z + 0.125 * footScale, 0.5, 1, [[toeBone, 1]]);
  const lastRow = ringStarts[ringStarts.length - 1];
  for (let s = 0; s < radial; s++) {
    b.indices.push(ballCenter, lastRow + s, lastRow + s + 1);
  }

  // 5 sculpted toes (Hallux big toe inward = side * -0.025, outer pinky toe outward = side * +0.028)
  const toes = [
    { xOff: -side * 0.024, len: 0.044, r: 0.0105 },
    { xOff: -side * 0.010, len: 0.041, r: 0.0085 },
    { xOff: side * 0.004, len: 0.037, r: 0.008 },
    { xOff: side * 0.017, len: 0.032, r: 0.0074 },
    { xOff: side * 0.028, len: 0.026, r: 0.0066 },
  ];
  for (const toe of toes) {
    const tStart = new THREE.Vector3(
      ankleWorld.x + toe.xOff * footScale,
      Math.max(0.012, soleCenterY - 0.008),
      ankleWorld.z + 0.12 * footScale
    );
    const tEnd = new THREE.Vector3(
      tStart.x,
      Math.max(0.01, tStart.y - 0.003),
      tStart.z + toe.len * footScale
    );
    addAnatomicalLimb(
      b,
      tStart,
      tEnd,
      [toe.r * footScale, toe.r * 0.8 * footScale],
      [[[toeBone, 1]], [[toeBone, 1]]],
      6
    );
  }
}

function finalizeSkinnedGeometry(b: SkinnedVertexBuilder): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(b.positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uvs, 2));
  if (b.hasColors && b.colors.length === b.positions.length) {
    geo.setAttribute('color', new THREE.Float32BufferAttribute(b.colors, 3));
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(b.skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(b.skinWeights, 4));
  geo.setIndex(b.indices);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Builds the detailed sculpted anatomical body SkinnedMesh (torso, pelvis, chest/back/abdomen,
 * neck, arms, forearms, palms, 5-fingered hands, thighs, calves, ankles, feet & 5 toes).
 */
function buildAnatomicalBodyGeometry(
  spec: HumanAppearanceSpec,
  skeletonInst: HumanoidSkeletonInstance,
  isShortSleeveOverride?: boolean,
  isShortsOverride?: boolean
): THREE.BufferGeometry {
  const b = createBuilder(skeletonInst);
  const { heightScale: h, shoulderWidth: shW, hipWidth: hipW, torsoDepth: td, waistRatio, muscleTone, isFemale } =
    spec.proportions;
  const rSegs = spec.detailLevel === 'hero' ? 16 : 12;
  const isShortSleeve =
    isShortSleeveOverride ??
    (spec.outfit.upperStyle === 'tshirt_casual' || spec.outfit.upperStyle === 'work_vest');
  const isShorts = isShortsOverride ?? spec.outfit.lowerStyle === 'athletic_shorts';

  const hipY = skeletonInst.hipBaseHeight;
  const waistW = (isFemale ? 0.118 : 0.138) * waistRatio;
  const chestW = (isFemale ? 0.155 : 0.184) * shW * (1 + muscleTone * 0.06);
  const pelvisW = (isFemale ? 0.168 : 0.156) * hipW;
  // Covered torso core is recessed cleanly inside outer clothing so skin never clips through garments,
  // while exposed collarbones and neck connect seamlessly up into the base of the skull.
  const coverShrink = 0.78;

  loftSkinnedRings(
    b,
    [
      {
        y: hipY - 0.08 * h,
        rx: pelvisW * 0.74,
        rz: 0.08 * td,
        weights: [['Hips', 1]],
      },
      {
        y: hipY + 0.01 * h,
        rx: pelvisW * coverShrink,
        rz: 0.086 * td,
        weights: [['Hips', 0.9], ['Spine', 0.1]],
      },
      {
        y: hipY + 0.12 * h,
        rx: waistW * coverShrink,
        rz: 0.078 * td,
        weights: [['Hips', 0.25], ['Spine', 0.75]],
      },
      {
        y: hipY + 0.24 * h,
        rx: waistW * coverShrink,
        rz: 0.08 * td,
        weights: [['Spine', 0.55], ['Chest', 0.45]],
      },
      {
        y: hipY + 0.36 * h,
        rx: chestW * coverShrink,
        rz: 0.09 * td,
        weights: [['Chest', 0.75], ['UpperChest', 0.25]],
      },
      {
        y: hipY + 0.46 * h,
        rx: chestW * coverShrink * 0.92,
        rz: 0.085 * td,
        weights: [['UpperChest', 0.85], ['Neck', 0.15]],
      },
      {
        y: hipY + 0.53 * h,
        rx: 0.056 * shW,
        rz: 0.054 * td,
        weights: [['UpperChest', 0.35], ['Neck', 0.65]],
      },
      {
        y: hipY + 0.6 * h,
        rx: isFemale ? 0.044 : 0.049,
        rz: isFemale ? 0.044 : 0.049,
        zOffset: 0.01,
        weights: [['Neck', 0.8], ['Head', 0.2]],
      },
      {
        y: hipY + 0.69 * h,
        rx: isFemale ? 0.04 : 0.044,
        rz: isFemale ? 0.04 : 0.045,
        zOffset: 0.018,
        weights: [['Neck', 0.2], ['Head', 0.8]],
      },
    ],
    rSegs,
    true,
    true
  );

  // Arms + Elbows + Forearms + 5-Fingered Hands
  const shWorldY = hipY + 0.505 * h;
  const shSpanX = (isFemale ? 0.175 : 0.198) * shW;
  const armR = (isFemale ? 0.042 : 0.049) * (0.94 + muscleTone * 0.12);

  for (const side of [1, -1] as const) {
    const p = side === 1 ? 'Left' : 'Right';
    const shoulderPt = new THREE.Vector3(
      side * (isShortSleeve ? shSpanX : shSpanX - 0.016),
      isShortSleeve ? shWorldY : shWorldY - 0.036,
      0.002
    );
    const elbowPt = new THREE.Vector3(side * shSpanX, shWorldY - skeletonInst.upperArmLength, -0.004);
    const wristPt = new THREE.Vector3(side * shSpanX, elbowPt.y - skeletonInst.forearmLength, 0.004);

    // Upper Arm (under sleeve/shoulder cap: recessed cleanly so shoulder sleeve never clips)
    const upR0 = isShortSleeve ? armR * 0.72 : armR * 0.46;
    const upR1 = isShortSleeve ? armR * 0.96 : armR * 0.62;
    addAnatomicalLimb(
      b,
      shoulderPt,
      elbowPt,
      [upR0, upR0, upR1, upR1 * 0.84],
      [
        [[`${p}Clavicle` as HumanoidBoneName, 0.25], [`${p}UpperArm` as HumanoidBoneName, 0.75]],
        [[`${p}UpperArm` as HumanoidBoneName, 1]],
        [[`${p}UpperArm` as HumanoidBoneName, 0.85], [`${p}Forearm` as HumanoidBoneName, 0.15]],
        [[`${p}UpperArm` as HumanoidBoneName, 0.45], [`${p}Forearm` as HumanoidBoneName, 0.55]],
      ],
      Math.max(8, rSegs - 4)
    );

    // Forearm (exposed muscular forearm for short sleeves, slimmed up to cuff for long sleeves)
    const fScale = isShortSleeve ? 1.0 : 0.76;
    addAnatomicalLimb(
      b,
      elbowPt,
      wristPt,
      [armR * 0.82 * fScale, armR * 0.78 * fScale, armR * 0.64 * fScale, armR * 0.52],
      [
        [[`${p}UpperArm` as HumanoidBoneName, 0.2], [`${p}Forearm` as HumanoidBoneName, 0.8]],
        [[`${p}Forearm` as HumanoidBoneName, 1]],
        [[`${p}Forearm` as HumanoidBoneName, 0.9], [`${p}Hand` as HumanoidBoneName, 0.1]],
        [[`${p}Forearm` as HumanoidBoneName, 0.35], [`${p}Hand` as HumanoidBoneName, 0.65]],
      ],
      Math.max(8, rSegs - 4)
    );

    addSculptedHand(b, skeletonInst, side, wristPt, isFemale ? 0.92 : 1.0, Math.max(8, rSegs - 4));
  }

  // Legs + Knees + Calves + Ankles (full anatomical legs exposed neatly when wearing shorts, tucked cleanly under long trousers)
  const legSpanX = 0.095 * hipW;
  const legScale = isShorts ? 0.96 : 0.74;
  const thighR = (isFemale ? 0.082 : 0.086) * (0.92 + muscleTone * 0.1) * legScale;
  for (const side of [1, -1] as const) {
    const p = side === 1 ? 'Left' : 'Right';
    const hipJoint = new THREE.Vector3(side * legSpanX, hipY - 0.02 * h, 0);
    const kneePt = new THREE.Vector3(side * legSpanX, hipJoint.y - skeletonInst.thighLength, 0.008);
    const anklePt = new THREE.Vector3(side * legSpanX, kneePt.y - skeletonInst.shinLength, -0.004);

    addAnatomicalLimb(
      b,
      hipJoint,
      kneePt,
      [thighR * (isShorts ? 0.76 : 1.0), thighR * 0.92, thighR * 0.76, thighR * 0.66],
      [
        [['Hips', 0.25], [`${p}Thigh` as HumanoidBoneName, 0.75]],
        [[`${p}Thigh` as HumanoidBoneName, 1]],
        [[`${p}Thigh` as HumanoidBoneName, 0.85], [`${p}Shin` as HumanoidBoneName, 0.15]],
        [[`${p}Thigh` as HumanoidBoneName, 0.45], [`${p}Shin` as HumanoidBoneName, 0.55]],
      ],
      Math.max(8, rSegs - 4),
      1.04
    );

    addAnatomicalLimb(
      b,
      kneePt,
      anklePt,
      [thighR * 0.64, thighR * 0.7, thighR * 0.56, thighR * 0.48],
      [
        [[`${p}Thigh` as HumanoidBoneName, 0.2], [`${p}Shin` as HumanoidBoneName, 0.8]],
        [[`${p}Shin` as HumanoidBoneName, 1]],
        [[`${p}Shin` as HumanoidBoneName, 0.92], [`${p}Foot` as HumanoidBoneName, 0.08]],
        [[`${p}Shin` as HumanoidBoneName, 0.3], [`${p}Foot` as HumanoidBoneName, 0.7]],
      ],
      Math.max(8, rSegs - 4),
      1.02
    );

    addSculptedFootWithToes(
      b,
      side,
      anklePt,
      spec.outfit.footwearStyle === 'sandals' ? h * 0.92 : h * 0.76
    );
  }

  return finalizeSkinnedGeometry(b);
}

/**
 * Builds sculpted anatomical Head & detailed Face (forehead/temples, brow ridge,
 * orbital sockets, nose bridge/nostrils, cheekbones, lips, jaw/chin, ears & neck transition)
 * + 9 Facial MorphTargets preserving original morph order.
 */
function buildSculptedHeadAndFaceGeometry(
  spec: HumanAppearanceSpec,
  skeletonInst: HumanoidSkeletonInstance
): THREE.BufferGeometry {
  const b = createBuilder(skeletonInst, true);
  const { heightScale: h, isFemale } = spec.proportions;
  const facial = deriveProceduralFacialStructure({
    id: spec.id,
    isFemale: Boolean(isFemale),
    jawWidth: spec.jawWidth,
    cheekFullness: spec.cheekFullness,
    noseLength: spec.noseLength,
    lipFullness: spec.lipFullness,
    browStrength: spec.browStrength,
    hairStyle: spec.hairStyle,
  });
  const headCenterY = skeletonInst.hipBaseHeight + 0.764 * h;
  const headCenterZ = 0.015;

  const lonSegs = spec.detailLevel === 'hero' ? 28 : 20;
  const latSegs = spec.detailLevel === 'hero' ? 22 : 16;
  const baseRx = isFemale ? 0.077 : 0.082;
  const baseRy = (isFemale ? 0.101 : 0.107) * (1 + facial.foreheadHeight * 0.18);
  const baseRz = isFemale ? 0.091 : 0.097;

  const morphBlink: number[] = [];
  const morphJaw: number[] = [];
  const morphSmile: number[] = [];
  const morphConcern: number[] = [];
  const morphSurprised: number[] = [];
  const morphAngry: number[] = [];
  const morphBrowTalk: number[] = [];
  const morphFrown: number[] = [];
  const morphCheekRaise: number[] = [];

  for (let lat = 0; lat <= latSegs; lat++) {
    const v = lat / latSegs;
    const phi = v * Math.PI;
    const ny = Math.cos(phi);
    const ringR = Math.sin(phi);

    for (let lon = 0; lon <= lonSegs; lon++) {
      const u = lon / lonSegs;
      const theta = u * Math.PI * 2;
      const nx = Math.sin(theta) * ringR;
      const nz = Math.cos(theta) * ringR;

      let sx = nx * baseRx;
      let sy = ny * baseRy;
      let sz = nz * baseRz;

      // Forehead & Temples subtle planar sculpting
      if (ny > 0.25) {
        const templeMask =
          Math.exp(-Math.pow(ny - 0.48, 2) * 16) *
          Math.exp(-Math.pow(Math.abs(nx) - 0.56, 2) * 12);
        sx += Math.sign(nx) * templeMask * facial.templeWidth * 0.018;
      }

      // Sculpt cranium & lower jaw taper + chin projection
      if (ny < 0.0) {
        const jawT = Math.min(1, -ny);
        const jawTaper = (1 - jawT * 0.24) * (1 + facial.jawWidth * (isFemale ? 0.55 : 1.0));
        sx *= jawTaper;
        if (nz > 0) {
          const chinMask = Math.exp(-nx * nx * 8) * Math.max(0, -ny - 0.35);
          sz += chinMask * ((isFemale ? 0.011 : 0.018) + facial.chinProminence * 0.035);
        }
      } else {
        if (nz < 0) sz *= 1.04;
      }

      // Cheekbones & Cheek fullness
      const cheekZone =
        Math.exp(-Math.pow(ny + 0.05, 2) * 15) *
        Math.exp(-Math.pow(Math.abs(nx) - 0.44, 2) * 14) *
        Math.max(0, nz);
      sz += cheekZone * (0.012 + facial.cheekboneProminence * 0.017);
      sx += Math.sign(nx) * cheekZone * (0.007 + facial.cheekboneProminence * 0.011);

      // Brow ridge & deep orbital eye sockets
      const eyeCenterNx = 0.34 + facial.eyeSpacingOffset * 4.5;
      const browZone =
        Math.exp(-Math.pow(ny - 0.28, 2) * 32) *
        Math.exp(-Math.pow(Math.abs(nx) - eyeCenterNx * 0.9, 2) * 15) *
        Math.max(0, nz);
      sz += browZone * (0.01 + spec.browStrength * 0.011);

      const eyeSocketLobe =
        Math.exp(-Math.pow(ny - 0.11, 2) * 26) *
        Math.exp(-Math.pow(Math.abs(nx) - eyeCenterNx, 2) * 14) *
        Math.max(0, nz);
      sz -= eyeSocketLobe * 0.025;

      // Sculpted Nose Bridge, Tip & Nostrils
      const bridgeSpread = 62 / (facial.noseBridgeWidth * facial.noseBridgeWidth);
      const noseCenter = Math.exp(-nx * nx * bridgeSpread) * Math.max(0, nz);
      const noseProfile =
        Math.exp(-Math.pow(ny + 0.03, 2) * 28) *
        (ny < 0.22 && ny > -0.24 ? 1 : 0);
      const noseProjection = (0.022 + facial.noseLength * 0.014) * noseCenter * noseProfile;
      sz += noseProjection;
      const nostrilFlare =
        Math.exp(-Math.pow(ny + 0.14, 2) * 90) *
        Math.exp(-Math.pow(Math.abs(nx) - 0.14, 2) * 65) *
        Math.max(0, nz);
      sz += nostrilFlare * 0.0085;

      // Sculpted Upper & Lower Lips + Mouth Crease
      const mouthZone = Math.exp(-nx * nx * 24) * Math.max(0, nz);
      const upperLip = Math.exp(-Math.pow(ny + 0.31, 2) * 180) * mouthZone;
      const mouthCrease = Math.exp(-Math.pow(ny + 0.365, 2) * 260) * mouthZone;
      const lowerLip = Math.exp(-Math.pow(ny + 0.41, 2) * 170) * mouthZone;
      const lipAmp = 0.0085 + facial.lipFullness * 0.0085;
      sz += (upperLip + lowerLip) * lipAmp - mouthCrease * 0.0075;

      // Subtle anatomical tonal variation (soft blush cheeks, lips, orbital depth, forehead/chin subtle gradients)
      const lipMask = Math.min(1, (upperLip + lowerLip) * 1.35);
      const stubbleMask =
        spec.facialHair === 'light_stubble' && ny < -0.26 && ny > -0.82 && nz > -0.15
          ? (1 - lipMask) * Math.min(1, (-ny - 0.26) * 2.2) * Math.min(1, (nz + 0.15) * 1.8) * 0.15
          : 0;
      const noseTipWarmth = Math.min(1, noseCenter * Math.exp(-Math.pow(ny + 0.12, 2) * 55)) * 0.04;
      const creaseDark = Math.min(
        0.38,
        mouthCrease * 0.56 + eyeSocketLobe * 0.21 + Math.max(0, -ny - 0.72) * 0.32 + stubbleMask
      );
      const rCol = THREE.MathUtils.clamp(
        1.0 - creaseDark - lipMask * 0.1 + cheekZone * 0.045 + noseTipWarmth,
        0.55,
        1.06
      );
      const gCol = THREE.MathUtils.clamp(1.0 - creaseDark - lipMask * 0.36, 0.44, 1.02);
      const bCol = THREE.MathUtils.clamp(1.0 - creaseDark - lipMask * 0.38, 0.42, 1.02);

      const worldX = sx;
      const worldY = headCenterY + sy;
      const worldZ = headCenterZ + sz;

      const jawWeight = ny < -0.25 && nz > 0.05 ? 0.55 : 0;
      const neckWeight = ny < -0.68 ? 0.28 : 0;
      const headWeight = 1 - jawWeight - neckWeight;
      const weights: Array<[HumanoidBoneName, number]> = [['Head', headWeight]];
      if (jawWeight > 0) weights.push(['Jaw', jawWeight]);
      if (neckWeight > 0) weights.push(['Neck', neckWeight]);

      addWeightedVertex(b, worldX, worldY, worldZ, u, v, weights, [rCol, gCol, bCol]);

      // Compute Facial Morph Deltas
      const eyelidCloseMask =
        Math.exp(-Math.pow(ny - 0.16, 2) * 75) *
        Math.exp(-Math.pow(Math.abs(nx) - eyeCenterNx, 2) * 26) *
        Math.max(0, nz);
      morphBlink.push(0, -eyelidCloseMask * 0.0155, eyelidCloseMask * 0.012);

      const lowerMouthJawMask =
        (ny < -0.35 ? Math.min(1, (-ny - 0.35) * 2.2) : 0) *
        Math.max(0, nz + 0.25) *
        Math.exp(-nx * nx * 4.5);
      morphJaw.push(0, -lowerMouthJawMask * 0.022, -lowerMouthJawMask * 0.005);

      const smileCornerMask =
        Math.exp(-Math.pow(ny + 0.36, 2) * 65) *
        Math.exp(-Math.pow(Math.abs(nx) - 0.24, 2) * 25) *
        Math.max(0, nz);
      morphSmile.push(
        Math.sign(nx) * smileCornerMask * 0.0075,
        smileCornerMask * 0.01 + cheekZone * 0.0045,
        cheekZone * 0.0045
      );

      const innerBrowMask =
        Math.exp(-Math.pow(ny - 0.27, 2) * 48) *
        Math.exp(-Math.pow(Math.abs(nx) - 0.16, 2) * 22) *
        Math.max(0, nz);
      morphConcern.push(0, innerBrowMask * 0.0085 - smileCornerMask * 0.006, 0);

      morphSurprised.push(
        0,
        browZone * 0.0115 + eyelidCloseMask * 0.004 - lowerMouthJawMask * 0.016,
        0
      );

      morphAngry.push(
        -Math.sign(nx) * innerBrowMask * 0.0055,
        -innerBrowMask * 0.0105,
        innerBrowMask * 0.004
      );

      morphBrowTalk.push(0, browZone * 0.0085, 0);

      // Phase 86 new morphs: frown (sad/disappointed lip corner pull) & cheekRaise (Duchenne smile/squint)
      morphFrown.push(
        -Math.sign(nx) * smileCornerMask * 0.003,
        -smileCornerMask * 0.0095 - lowerLip * 0.002,
        -smileCornerMask * 0.002
      );
      morphCheekRaise.push(
        Math.sign(nx) * cheekZone * 0.003,
        cheekZone * 0.008 + eyelidCloseMask * 0.0035,
        cheekZone * 0.005
      );
    }
  }

  const stride = lonSegs + 1;
  for (let lat = 0; lat < latSegs; lat++) {
    for (let lon = 0; lon < lonSegs; lon++) {
      const a = lat * stride + lon;
      const bIdx = a + stride;
      const c = a + 1;
      const d = bIdx + 1;
      b.indices.push(a, bIdx, c);
      b.indices.push(c, bIdx, d);
    }
  }

  // Sculpted Left & Right External Ears (bound cleanly to Head)
  for (const side of [1, -1] as const) {
    const earScale = facial.earScale;
    const earBase = new THREE.Vector3(
      side * (baseRx * 0.96),
      headCenterY,
      headCenterZ - 0.006
    );
    const earRings: LoftRingSpec[] = [
      {
        y: earBase.y - 0.02 * earScale,
        xOffset: earBase.x,
        zOffset: earBase.z,
        rx: 0.007 * earScale,
        rz: 0.011 * earScale,
        weights: [['Head', 1]],
      },
      {
        y: earBase.y,
        xOffset: earBase.x + side * 0.009 * earScale,
        zOffset: earBase.z - 0.002,
        rx: 0.008 * earScale,
        rz: 0.015 * earScale,
        weights: [['Head', 1]],
      },
      {
        y: earBase.y + 0.021 * earScale,
        xOffset: earBase.x + side * 0.006 * earScale,
        zOffset: earBase.z - 0.004,
        rx: 0.006 * earScale,
        rz: 0.012 * earScale,
        weights: [['Head', 1]],
      },
    ];
    const startVertCount = b.positions.length / 3;
    loftSkinnedRings(b, earRings, 8, true, true);
    const addedVerts = b.positions.length / 3 - startVertCount;
    for (let k = 0; k < addedVerts; k++) {
      const cIdx = (startVertCount + k) * 3;
      b.colors[cIdx] = 0.94;
      b.colors[cIdx + 1] = 0.89;
      b.colors[cIdx + 2] = 0.87;
      morphBlink.push(0, 0, 0);
      morphJaw.push(0, 0, 0);
      morphSmile.push(0, 0, 0);
      morphConcern.push(0, 0, 0);
      morphSurprised.push(0, 0, 0);
      morphAngry.push(0, 0, 0);
      morphBrowTalk.push(0, 0, 0);
      morphFrown.push(0, 0, 0);
      morphCheekRaise.push(0, 0, 0);
    }
  }

  const geo = finalizeSkinnedGeometry(b);
  geo.morphTargetsRelative = true;
  geo.morphAttributes.position = [
    new THREE.Float32BufferAttribute(morphBlink, 3),
    new THREE.Float32BufferAttribute(morphJaw, 3),
    new THREE.Float32BufferAttribute(morphSmile, 3),
    new THREE.Float32BufferAttribute(morphConcern, 3),
    new THREE.Float32BufferAttribute(morphSurprised, 3),
    new THREE.Float32BufferAttribute(morphAngry, 3),
    new THREE.Float32BufferAttribute(morphBrowTalk, 3),
    new THREE.Float32BufferAttribute(morphFrown, 3),
    new THREE.Float32BufferAttribute(morphCheekRaise, 3),
  ];
  return geo;
}

/**
 * Builds articulated left & right eyeballs seated cleanly inside orbital eye sockets
 * so iris, pupil & sclera are clearly visible and track gaze targets.
 */
function buildEyesSkinnedGeometry(
  spec: HumanAppearanceSpec,
  skeletonInst: HumanoidSkeletonInstance
): THREE.BufferGeometry {
  const b = createBuilder(skeletonInst);
  const h = spec.proportions.heightScale;
  const eyeY = skeletonInst.hipBaseHeight + 0.774 * h;
  const eyeZ = 0.097;

  for (const side of [1, -1] as const) {
    const bone: HumanoidBoneName = side === 1 ? 'LeftEye' : 'RightEye';
    const cx = side * 0.028;
    const sphere = new THREE.SphereGeometry(0.0145, 14, 12);
    const pos = sphere.attributes.position;
    const idx = sphere.index;
    const baseVertex = b.positions.length / 3;

    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const u = THREE.MathUtils.clamp(0.5 + px / 0.029, 0.05, 0.95);
      const v = THREE.MathUtils.clamp(0.5 + py / 0.029, 0.05, 0.95);
      addWeightedVertex(
        b,
        cx + px,
        eyeY + py,
        eyeZ + pz,
        pz > 0 ? u : 0.05,
        pz > 0 ? v : 0.05,
        [[bone, 1]]
      );
    }
    if (idx) {
      for (let i = 0; i < idx.count; i++) {
        b.indices.push(baseVertex + idx.getX(i));
      }
    }
    sphere.dispose();
  }

  return finalizeSkinnedGeometry(b);
}

/**
 * Builds sculpted eyebrows & upper eyelash accents bound to Head bone.
 */
function buildEyebrowsSkinnedGeometry(
  spec: HumanAppearanceSpec,
  skeletonInst: HumanoidSkeletonInstance
): THREE.BufferGeometry {
  const b = createBuilder(skeletonInst);
  const h = spec.proportions.heightScale;
  const facial = deriveProceduralFacialStructure({
    id: spec.id,
    isFemale: Boolean(spec.proportions.isFemale),
    jawWidth: spec.jawWidth,
    cheekFullness: spec.cheekFullness,
    noseLength: spec.noseLength,
    lipFullness: spec.lipFullness,
    browStrength: spec.browStrength,
    hairStyle: spec.hairStyle,
  });
  const browY = skeletonInst.hipBaseHeight + 0.796 * h;
  const lashY = skeletonInst.hipBaseHeight + 0.785 * h;
  const t = facial.eyebrowThickness;

  for (const side of [1, -1] as const) {
    const inner = new THREE.Vector3(side * 0.013, browY, 0.118);
    const mid = new THREE.Vector3(side * 0.029, browY + 0.0045 + facial.eyebrowArch, 0.115);
    const outer = new THREE.Vector3(side * 0.047, browY - 0.001, 0.101);
    addAnatomicalLimb(b, inner, mid, [0.0052 * t, 0.0055 * t], [[['Head', 1]], [['Head', 1]]], 6);
    addAnatomicalLimb(b, mid, outer, [0.0052 * t, 0.0034 * t], [[['Head', 1]], [['Head', 1]]], 6);

    addAnatomicalLimb(
      b,
      new THREE.Vector3(side * 0.016, lashY, 0.113),
      new THREE.Vector3(side * 0.04, lashY - 0.002, 0.105),
      [0.0032, 0.0028],
      [[['Head', 1]], [['Head', 1]]],
      5
    );
  }
  return finalizeSkinnedGeometry(b);
}

/**
 * Builds one of 12 distinct skull-hugging sculpted hairstyles weighted to the Head bone.
 * Flowing back ponytails, long layered tails & braided tails live cleanly in the dynamic
 * child pivot group so Phase 88 wind/motion hair physics drives them without mesh stretch.
 */
function buildHairSkinnedGeometry(
  spec: HumanAppearanceSpec,
  skeletonInst: HumanoidSkeletonInstance
): THREE.BufferGeometry {
  const b = createBuilder(skeletonInst);
  const { heightScale: h, isFemale } = spec.proportions;
  const headY = skeletonInst.hipBaseHeight + 0.764 * h;
  const headZ = 0.015;
  const rx = (isFemale ? 0.077 : 0.082) + 0.0095;
  const ry = (isFemale ? 0.101 : 0.107) + 0.0075;
  const rz = (isFemale ? 0.091 : 0.097) + 0.011;

  const isReceding = spec.hairStyle === 'receding_senior';
  const crownLift =
    spec.hairStyle === 'curly_crop' || spec.hairStyle === 'curly_voluminous'
      ? 1.036
      : spec.hairStyle === 'short_textured'
      ? 1.018
      : spec.hairStyle === 'buzz_fade'
      ? 1.005
      : spec.hairStyle === 'braided_crown'
      ? 1.024
      : 1.014;

  const lonSegs = 22;
  const latSegs = 14;
  const baseIdx = b.positions.length / 3;

  for (let lat = 0; lat <= latSegs; lat++) {
    const v = lat / latSegs;
    const baseMaxPhi =
      spec.hairStyle === 'wavy_shoulder' ||
      spec.hairStyle === 'bob_cut' ||
      spec.hairStyle === 'long_layered' ||
      spec.hairStyle === 'curly_voluminous'
        ? 0.89
        : isReceding
        ? 0.82
        : 0.86;

    for (let lon = 0; lon <= lonSegs; lon++) {
      const u = lon / lonSegs;
      const theta = u * Math.PI * 2;
      const frontOpenWeight = Math.pow(Math.max(0, Math.cos(theta)), 1.4);
      const maxPhiHere = baseMaxPhi - frontOpenWeight * 0.52;
      const phi = v * Math.PI * maxPhiHere;
      const ny = Math.cos(phi);
      const ringR = Math.sin(phi);
      const nx = Math.sin(theta) * ringR;
      const nz = Math.cos(theta) * ringR;

      let sx = nx * rx;
      let sy = ny * ry * crownLift;
      let sz = nz * rz;

      if (nz > 0.05) {
        const frontCut = Math.max(0, nz - 0.05);
        sy += frontCut * (isReceding ? 0.032 : 0.012);
        sz += Math.min(1, nz * 1.3) * 0.009;
        if (spec.hairStyle === 'short_textured' || spec.hairStyle === 'side_part') {
          sy += Math.sin(u * Math.PI * 6) * 0.0025 * frontCut;
          sz += 0.005 * frontCut;
        }
      }
      if (spec.hairStyle === 'curly_crop' || spec.hairStyle === 'curly_voluminous') {
        const curlAmp = spec.hairStyle === 'curly_voluminous' ? 0.0075 : 0.004;
        const curlWave = Math.sin(theta * 9 + v * 12) * curlAmp;
        sx += nx * curlWave;
        sz += nz * curlWave;
        sy += 0.003;
      }
      if (spec.hairStyle === 'braided_crown') {
        const braidRidge = Math.sin(theta * 14 + v * 4) * 0.0035;
        sx += nx * braidRidge;
        sz += nz * braidRidge;
      }
      if (nz < -0.15 && ny < -0.2) {
        const napeBack = Math.min(1, (-nz - 0.15) * 1.4) * Math.min(1, (-ny - 0.2) * 1.6);
        sz -= napeBack * 0.011;
      }

      addWeightedVertex(
        b,
        sx,
        headY + sy,
        headZ - 0.001 + sz,
        u,
        v,
        [['Head', 1]]
      );
    }
  }

  const stride = lonSegs + 1;
  for (let lat = 0; lat < latSegs; lat++) {
    for (let lon = 0; lon < lonSegs; lon++) {
      const a = baseIdx + lat * stride + lon;
      const bIdx = a + stride;
      b.indices.push(a, bIdx, a + 1);
      b.indices.push(a + 1, bIdx, bIdx + 1);
    }
  }

  if (spec.hairStyle === 'bun_updo') {
    loftSkinnedRings(
      b,
      [
        { y: headY + 0.034, xOffset: 0, zOffset: headZ - 0.085, rx: 0.032, rz: 0.03, weights: [['Head', 1]] },
        { y: headY + 0.072, xOffset: 0, zOffset: headZ - 0.104, rx: 0.038, rz: 0.035, weights: [['Head', 1]] },
        { y: headY + 0.102, xOffset: 0, zOffset: headZ - 0.092, rx: 0.024, rz: 0.022, weights: [['Head', 1]] },
      ],
      10,
      true,
      true
    );
  } else if (spec.hairStyle === 'bob_cut' || spec.hairStyle === 'wavy_shoulder' || spec.hairStyle === 'long_layered') {
    const dropLen =
      spec.hairStyle === 'long_layered'
        ? 0.13
        : spec.hairStyle === 'wavy_shoulder'
        ? 0.115
        : 0.075;
    for (const side of [1, -1] as const) {
      addAnatomicalLimb(
        b,
        new THREE.Vector3(side * 0.08, headY + 0.012, headZ - 0.012),
        new THREE.Vector3(side * 0.092, headY - dropLen, headZ - 0.026),
        [0.023, 0.026, 0.017],
        [[['Head', 1]], [['Head', 0.85], ['Neck', 0.15]], [['Head', 0.7], ['UpperChest', 0.3]]],
        8
      );
    }
  }

  return finalizeSkinnedGeometry(b);
}

/**
 * Populates dynamic secondary hair locks/ponytails pivoted at the back of the
 * Head bone so Phase 88 wind/motion hair physics drives smooth bounce & trail.
 */
function populateDynamicHairPivot(
  pivot: THREE.Group,
  style: HairStyleId,
  hairMat: THREE.Material,
  heightScale: number
): void {
  while (pivot.children.length > 0) {
    const child = pivot.children[0] as THREE.Mesh;
    pivot.remove(child);
    child.geometry?.dispose();
  }
  // Head center is at +0.104*h above Head bone origin; attach dynamic hair just behind occipital skull
  pivot.position.set(0, 0.112 * heightScale, -0.096);

  if (style === 'sleek_ponytail') {
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.009, 0.21, 10), hairMat);
    tail.position.set(0, -0.1, -0.018);
    tail.rotation.x = 0.16;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.005, 6, 12), hairMat);
    cuff.rotation.x = Math.PI / 2;
    pivot.add(tail, cuff);
  } else if (style === 'long_layered' || style === 'wavy_shoulder') {
    const len = style === 'long_layered' ? 0.26 : 0.19;
    for (const xOff of [-0.036, 0, 0.036]) {
      const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.018, len, 8), hairMat);
      lock.position.set(xOff, -len * 0.48, -0.012);
      lock.rotation.x = 0.12;
      pivot.add(lock);
    }
  } else if (style === 'braided_crown') {
    for (let s = 0; s < 5; s++) {
      const r = 0.022 - s * 0.0026;
      const bead = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), hairMat);
      bead.position.set(0, -0.025 - s * 0.036, -0.016 - s * 0.004);
      pivot.add(bead);
    }
  } else if (style === 'bob_cut' || style === 'curly_voluminous') {
    for (const xOff of [-0.044, 0, 0.044]) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(style === 'curly_voluminous' ? 0.036 : 0.026, 8, 6),
        hairMat
      );
      puff.position.set(xOff, -0.05, -0.008);
      pivot.add(puff);
    }
  }
}

/**
 * Builds optional sculpted facial hair (trimmed beard, mustache, or light stubble layer).
 */
function buildFacialHairGeometry(
  spec: HumanAppearanceSpec,
  skeletonInst: HumanoidSkeletonInstance
): THREE.BufferGeometry | null {
  if (spec.facialHair === 'none' || spec.facialHair === 'light_stubble') return null;
  const b = createBuilder(skeletonInst);
  const h = spec.proportions.heightScale;
  const headY = skeletonInst.hipBaseHeight + 0.764 * h;
  const headZ = 0.015;

  if (spec.facialHair === 'mustache' || spec.facialHair === 'trimmed_beard') {
    addAnatomicalLimb(
      b,
      new THREE.Vector3(-0.02, headY - 0.029, headZ + 0.084),
      new THREE.Vector3(0.02, headY - 0.029, headZ + 0.084),
      [0.004, 0.0055, 0.004],
      [[['Head', 1]], [['Head', 1]], [['Head', 1]]],
      6
    );
  }
  if (spec.facialHair === 'trimmed_beard') {
    loftSkinnedRings(
      b,
      [
        {
          y: headY - 0.098,
          xOffset: 0,
          zOffset: headZ + 0.024,
          rx: 0.038,
          rz: 0.044,
          weights: [['Head', 0.55], ['Jaw', 0.45]],
        },
        {
          y: headY - 0.058,
          xOffset: 0,
          zOffset: headZ + 0.014,
          rx: 0.056,
          rz: 0.056,
          weights: [['Head', 0.65], ['Jaw', 0.35]],
        },
      ],
      12,
      true,
      true
    );
  }
  return finalizeSkinnedGeometry(b);
}

/**
 * Builds interchangeable Upper Garment SkinnedMesh weighted cleanly to Torso/Spine/Shoulders/Arms.
 */
function buildUpperGarmentGeometry(
  outfit: CharacterOutfitConfig,
  proportions: HumanBodyProportions,
  skeletonInst: HumanoidSkeletonInstance
): THREE.BufferGeometry {
  const b = createBuilder(skeletonInst);
  const { heightScale: h, shoulderWidth: shW, waistRatio, torsoDepth: td, muscleTone, isFemale } =
    proportions;
  const hipY = skeletonInst.hipBaseHeight;
  const clearance =
    outfit.upperStyle === 'hoodie_parka' ||
    outfit.upperStyle === 'long_coat' ||
    outfit.upperStyle === 'raincoat'
      ? 0.023
      : outfit.upperStyle === 'bomber_jacket' ||
        outfit.upperStyle === 'tailored_blazer' ||
        outfit.upperStyle === 'sweater_knit' ||
        outfit.upperStyle === 'sportswear_track'
      ? 0.018
      : 0.013;

  const waistW = (isFemale ? 0.12 : 0.14) * waistRatio + clearance;
  const chestW = (isFemale ? 0.158 : 0.186) * shW * (1 + muscleTone * 0.06) + clearance;
  const bustAdd = (isFemale ? 0.034 : 0.016 + muscleTone * 0.01) + clearance * 0.35;

  const hemY =
    outfit.upperStyle === 'long_coat' || outfit.upperStyle === 'raincoat'
      ? hipY - 0.14 * h
      : outfit.upperStyle === 'tailored_blazer' || outfit.upperStyle === 'hoodie_parka'
      ? hipY + 0.015 * h
      : hipY + 0.055 * h;

  loftSkinnedRings(
    b,
    [
      {
        y: hemY,
        rx: waistW * (outfit.upperStyle === 'long_coat' || outfit.upperStyle === 'raincoat' ? 1.15 : 1.07),
        rz: (0.108 + clearance) * td,
        weights: [['Hips', 0.65], ['Spine', 0.35]],
      },
      {
        y: hipY + 0.17 * h,
        rx: waistW * 1.04,
        rz: (0.106 + clearance) * td,
        weights: [['Spine', 0.7], ['Chest', 0.3]],
      },
      {
        y: hipY + 0.32 * h,
        rx: chestW * 0.96,
        rz: (0.12 + clearance) * td,
        bustFront: bustAdd,
        pinchBack: 0.012,
        weights: [['Chest', 0.75], ['UpperChest', 0.25]],
      },
      {
        y: hipY + 0.44 * h,
        rx: chestW * 1.03,
        rz: (0.118 + clearance) * td,
        bustFront: bustAdd * 0.65,
        pinchBack: 0.01,
        weights: [['UpperChest', 0.9], ['Neck', 0.1]],
      },
      {
        y: hipY + 0.505 * h,
        rx: chestW * 0.94,
        rz: (0.095 + clearance) * td,
        weights: [['UpperChest', 0.85], ['Neck', 0.15]],
      },
      {
        y: hipY + 0.545 * h,
        rx: 0.072 * shW + clearance * 0.45,
        rz: 0.07 * td + clearance * 0.45,
        weights: [['UpperChest', 0.45], ['Neck', 0.55]],
      },
    ],
    14,
    true,
    true
  );

  // Stand Collar / Blazer Lapels / Coat / Raincoat / Track Collar
  if (
    outfit.upperStyle === 'bomber_jacket' ||
    outfit.upperStyle === 'hoodie_parka' ||
    outfit.upperStyle === 'tailored_blazer' ||
    outfit.upperStyle === 'uniform_tunic' ||
    outfit.upperStyle === 'long_coat' ||
    outfit.upperStyle === 'raincoat' ||
    outfit.upperStyle === 'sportswear_track'
  ) {
    loftSkinnedRings(
      b,
      [
        {
          y: hipY + 0.53 * h,
          rx: 0.068 * shW + clearance * 0.45,
          rz: 0.07 + clearance * 0.4,
          weights: [['UpperChest', 0.3], ['Neck', 0.7]],
        },
        {
          y: hipY + 0.588 * h,
          rx: 0.064 * shW + clearance * 0.45,
          rz: 0.066 + clearance * 0.3,
          zOffset: -0.006,
          weights: [['Neck', 0.85], ['Head', 0.15]],
        },
      ],
      12,
      true,
      true
    );
  }

  // Sleeves anchored seamlessly into the UpperChest shoulder yoke
  const shWorldY = hipY + 0.505 * h;
  const shSpanX = (isFemale ? 0.175 : 0.198) * shW;
  const sleeveR = (isFemale ? 0.044 : 0.052) * (0.94 + muscleTone * 0.12) + clearance * 0.72;
  const isShortSleeve = outfit.upperStyle === 'tshirt_casual' || outfit.upperStyle === 'work_vest';

  for (const side of [1, -1] as const) {
    const p = side === 1 ? 'Left' : 'Right';
    const seamAnchor = new THREE.Vector3(side * (shSpanX - 0.055), shWorldY - 0.022, 0.002);
    const shPt = new THREE.Vector3(side * (shSpanX - 0.004), shWorldY - 0.036, 0.002);
    const elPt = new THREE.Vector3(side * shSpanX, shWorldY - skeletonInst.upperArmLength, -0.004);
    const wrPt = new THREE.Vector3(side * shSpanX, elPt.y - skeletonInst.forearmLength * 0.9, 0.004);

    addAnatomicalLimb(
      b,
      seamAnchor,
      shPt,
      [sleeveR * 0.92, sleeveR * 0.95],
      [
        [['UpperChest', 0.45], [`${p}Clavicle` as HumanoidBoneName, 0.35], [`${p}UpperArm` as HumanoidBoneName, 0.2]],
        [[`${p}Clavicle` as HumanoidBoneName, 0.25], [`${p}UpperArm` as HumanoidBoneName, 0.75]],
      ],
      10
    );

    if (isShortSleeve) {
      const midArm = shPt.clone().lerp(elPt, 0.55);
      addAnatomicalLimb(
        b,
        shPt,
        midArm,
        [sleeveR * 0.95, sleeveR * 0.9],
        [
          [[`${p}Clavicle` as HumanoidBoneName, 0.2], [`${p}UpperArm` as HumanoidBoneName, 0.8]],
          [[`${p}UpperArm` as HumanoidBoneName, 1]],
        ],
        10
      );
    } else {
      addAnatomicalLimb(
        b,
        shPt,
        elPt,
        [sleeveR * 0.95, sleeveR * 0.92, sleeveR * 0.84],
        [
          [[`${p}Clavicle` as HumanoidBoneName, 0.25], [`${p}UpperArm` as HumanoidBoneName, 0.75]],
          [[`${p}UpperArm` as HumanoidBoneName, 1]],
          [[`${p}UpperArm` as HumanoidBoneName, 0.45], [`${p}Forearm` as HumanoidBoneName, 0.55]],
        ],
        10
      );
      addAnatomicalLimb(
        b,
        elPt,
        wrPt,
        [sleeveR * 0.84, sleeveR * 0.78, sleeveR * 0.64],
        [
          [[`${p}UpperArm` as HumanoidBoneName, 0.2], [`${p}Forearm` as HumanoidBoneName, 0.8]],
          [[`${p}Forearm` as HumanoidBoneName, 1]],
          [[`${p}Forearm` as HumanoidBoneName, 0.85], [`${p}Hand` as HumanoidBoneName, 0.15]],
        ],
        10
      );
    }
  }

  return finalizeSkinnedGeometry(b);
}

/**
 * Builds interchangeable Lower Garment SkinnedMesh (trousers / formal pants / jeans / cargo / chinos / athletic shorts).
 */
function buildLowerGarmentGeometry(
  outfit: CharacterOutfitConfig,
  proportions: HumanBodyProportions,
  skeletonInst: HumanoidSkeletonInstance
): THREE.BufferGeometry {
  const b = createBuilder(skeletonInst);
  const { heightScale: h, hipWidth: hipW, torsoDepth: td, waistRatio, muscleTone, isFemale } =
    proportions;
  const hipY = skeletonInst.hipBaseHeight;
  const isShorts = outfit.lowerStyle === 'athletic_shorts';
  const bag =
    outfit.lowerStyle === 'cargo_work_pants'
      ? 0.015
      : outfit.lowerStyle === 'slim_jeans'
      ? 0.008
      : outfit.lowerStyle === 'athletic_shorts'
      ? 0.014
      : 0.011;

  loftSkinnedRings(
    b,
    [
      {
        y: hipY - 0.075 * h,
        rx: (isFemale ? 0.172 : 0.16) * hipW + bag,
        rz: (0.114 + bag) * td,
        gluteBack: (isFemale ? 0.03 : 0.02) + bag * 0.4,
        weights: [['Hips', 1]],
      },
      {
        y: hipY + 0.03 * h,
        rx: (isFemale ? 0.15 : 0.145) * hipW + bag,
        rz: (0.11 + bag) * td,
        weights: [['Hips', 0.85], ['Spine', 0.15]],
      },
      {
        y: hipY + 0.095 * h,
        rx: (isFemale ? 0.122 : 0.14) * waistRatio + bag,
        rz: (0.098 + bag) * td,
        weights: [['Hips', 0.4], ['Spine', 0.6]],
      },
    ],
    14,
    true,
    true
  );

  const legSpanX = 0.095 * hipW;
  const thighR = (isFemale ? 0.082 : 0.086) * (0.92 + muscleTone * 0.1) + bag;
  for (const side of [1, -1] as const) {
    const p = side === 1 ? 'Left' : 'Right';
    const hipJoint = new THREE.Vector3(side * (legSpanX * 0.86), hipY - 0.005 * h, 0);
    const kneePt = new THREE.Vector3(side * legSpanX, hipJoint.y - skeletonInst.thighLength, 0.008);
    const anklePt = new THREE.Vector3(side * legSpanX, kneePt.y - skeletonInst.shinLength * 0.94, -0.004);

    if (isShorts) {
      const hemPt = hipJoint.clone().lerp(kneePt, 0.56);
      addAnatomicalLimb(
        b,
        hipJoint,
        hemPt,
        [thighR * 0.9, thighR * 0.94],
        [
          [['Hips', 0.25], [`${p}Thigh` as HumanoidBoneName, 0.75]],
          [[`${p}Thigh` as HumanoidBoneName, 1]],
        ],
        10,
        1.05
      );
    } else {
      addAnatomicalLimb(
        b,
        hipJoint,
        kneePt,
        [thighR * 0.86, thighR * 0.88, thighR * 0.76],
        [
          [['Hips', 0.25], [`${p}Thigh` as HumanoidBoneName, 0.75]],
          [[`${p}Thigh` as HumanoidBoneName, 1]],
          [[`${p}Thigh` as HumanoidBoneName, 0.45], [`${p}Shin` as HumanoidBoneName, 0.55]],
        ],
        10,
        1.05
      );
      addAnatomicalLimb(
        b,
        kneePt,
        anklePt,
        [thighR * 0.77, thighR * 0.72, thighR * 0.6],
        [
          [[`${p}Thigh` as HumanoidBoneName, 0.2], [`${p}Shin` as HumanoidBoneName, 0.8]],
          [[`${p}Shin` as HumanoidBoneName, 1]],
          [[`${p}Shin` as HumanoidBoneName, 0.7], [`${p}Foot` as HumanoidBoneName, 0.3]],
        ],
        10,
        1.03
      );
    }
  }
  return finalizeSkinnedGeometry(b);
}

/**
 * Builds sculpted footwear (sneakers, sports shoes, dress shoes, work boots, coastal loafers, sandals).
 */
function buildFootwearGeometry(
  outfit: CharacterOutfitConfig,
  proportions: HumanBodyProportions,
  skeletonInst: HumanoidSkeletonInstance
): THREE.BufferGeometry {
  const b = createBuilder(skeletonInst);
  const { heightScale: h, hipWidth: hipW, isFemale } = proportions;
  const fScale = h * (isFemale ? 0.95 : 1.02);
  const legSpanX = 0.095 * hipW;
  const ankleY =
    skeletonInst.hipBaseHeight - 0.02 * h - skeletonInst.thighLength - skeletonInst.shinLength;
  const isBoot = outfit.footwearStyle === 'work_boots';
  const isSandal = outfit.footwearStyle === 'sandals';

  for (const side of [1, -1] as const) {
    const p = side === 1 ? 'Left' : 'Right';
    const footBone = `${p}Foot` as HumanoidBoneName;
    const toeBone = `${p}ToeBase` as HumanoidBoneName;
    const shinBone = `${p}Shin` as HumanoidBoneName;
    const cx = side * legSpanX;

    if (isBoot) {
      addAnatomicalLimb(
        b,
        new THREE.Vector3(cx, ankleY + 0.1 * h, -0.004),
        new THREE.Vector3(cx, ankleY - 0.01, -0.004),
        [0.052 * fScale, 0.049 * fScale],
        [[[shinBone, 0.4], [footBone, 0.6]], [[footBone, 1]]],
        10
      );
    }

    const baseSoleY = Math.max(0.022, ankleY - 0.048 * fScale);
    const ryScale = isSandal ? 0.42 : 1.0;
    const shoeRings = [
      { z: -0.058 * fScale, y: baseSoleY + 0.012 * ryScale, rx: 0.036 * fScale, ry: 0.032 * fScale * ryScale, w: [[footBone, 1]] as Array<[HumanoidBoneName, number]> },
      { z: 0.002 * fScale, y: baseSoleY + 0.006 * ryScale, rx: 0.044 * fScale, ry: 0.038 * fScale * ryScale, w: [[footBone, 1]] as Array<[HumanoidBoneName, number]> },
      { z: 0.075 * fScale, y: baseSoleY + 0.004 * ryScale, rx: 0.047 * fScale, ry: 0.028 * fScale * ryScale, w: [[footBone, 0.65], [toeBone, 0.35]] as Array<[HumanoidBoneName, number]> },
      { z: 0.145 * fScale, y: baseSoleY, rx: 0.043 * fScale, ry: 0.021 * fScale * ryScale, w: [[footBone, 0.25], [toeBone, 0.75]] as Array<[HumanoidBoneName, number]> },
      { z: 0.182 * fScale, y: baseSoleY - 0.002, rx: 0.026 * fScale, ry: 0.014 * fScale * ryScale, w: [[toeBone, 1]] as Array<[HumanoidBoneName, number]> },
    ];
    const radial = 10;
    const rowStarts: number[] = [];
    for (let r = 0; r < shoeRings.length; r++) {
      const sr = shoeRings[r];
      rowStarts.push(b.positions.length / 3);
      for (let s = 0; s <= radial; s++) {
        const th = (s / radial) * Math.PI * 2;
        const vy = Math.max(0.001, sr.y + Math.sin(th) * sr.ry);
        addWeightedVertex(b, cx + Math.cos(th) * sr.rx, vy, sr.z, s / radial, r / 4, sr.w);
      }
    }
    const stride = radial + 1;
    for (let r = 0; r < shoeRings.length - 1; r++) {
      const a0 = rowStarts[r];
      const b0 = rowStarts[r + 1];
      for (let s = 0; s < radial; s++) {
        b.indices.push(a0 + s, b0 + s + 1, b0 + s);
        b.indices.push(a0 + s, a0 + s + 1, b0 + s + 1);
      }
    }
    const heelC = addWeightedVertex(b, cx, baseSoleY + 0.012, -0.062 * fScale, 0.5, 0, [[footBone, 1]]);
    for (let s = 0; s < radial; s++) {
      b.indices.push(heelC, rowStarts[0] + s + 1, rowStarts[0] + s);
    }
    const toeC = addWeightedVertex(b, cx, baseSoleY - 0.002, 0.186 * fScale, 0.5, 1, [[toeBone, 1]]);
    const lastR = rowStarts[rowStarts.length - 1];
    for (let s = 0; s < radial; s++) {
      b.indices.push(toeC, lastR + s, lastR + s + 1);
    }
  }
  return finalizeSkinnedGeometry(b);
}

/**
 * Builds Phoenix Carter's signature curved UV back emblem SkinnedMesh cleanly flush on the jacket back.
 */
function buildUVBackEmblemGeometry(
  proportions: HumanBodyProportions,
  skeletonInst: HumanoidSkeletonInstance
): THREE.BufferGeometry {
  const b = createBuilder(skeletonInst);
  const h = proportions.heightScale;
  const hipY = skeletonInst.hipBaseHeight;
  const yBot = hipY + 0.24 * h;
  const yTop = hipY + 0.42 * h;
  const zBackCenter = -((0.12 + 0.018) * proportions.torsoDepth + 0.019);
  const zBackEdge = zBackCenter + 0.011;

  // 3-column curved patch so edges wrap gently with the bomber jacket back
  addWeightedVertex(b, 0.082, yBot, zBackEdge, 0, 0, [['Chest', 0.8], ['UpperChest', 0.2]]);
  addWeightedVertex(b, 0.0, yBot, zBackCenter, 0.5, 0, [['Chest', 0.8], ['UpperChest', 0.2]]);
  addWeightedVertex(b, -0.082, yBot, zBackEdge, 1, 0, [['Chest', 0.8], ['UpperChest', 0.2]]);

  addWeightedVertex(b, 0.082, yTop, zBackEdge, 0, 1, [['Chest', 0.2], ['UpperChest', 0.8]]);
  addWeightedVertex(b, 0.0, yTop, zBackCenter, 0.5, 1, [['Chest', 0.2], ['UpperChest', 0.8]]);
  addWeightedVertex(b, -0.082, yTop, zBackEdge, 1, 1, [['Chest', 0.2], ['UpperChest', 0.8]]);

  b.indices.push(0, 1, 4, 0, 4, 3);
  b.indices.push(1, 2, 5, 1, 5, 4);
  return finalizeSkinnedGeometry(b);
}

/**
 * Creates a complete skinned, morph-capable anatomical 3D character mesh assembly
 * bound to a live HumanoidSkeletonInstance.
 */
export function buildCharacterMeshAssembly(
  spec: HumanAppearanceSpec,
  skeletonInst: HumanoidSkeletonInstance
): CharacterMeshAssembly {
  const rootGroup = new THREE.Group();
  rootGroup.name = `human_mesh_${spec.id}`;
  rootGroup.add(skeletonInst.rootBone);

  const skinTex = getSkinMicroTexture();
  const hairTex = getHairStrandTexture();
  const fabricTex = getFabricWeaveTexture(
    spec.outfit.upperStyle === 'tailored_blazer' ? 'suit' : 'jacket'
  );
  const denimTex = getFabricWeaveTexture('denim');
  const irisTex = getIrisTexture(spec.eyeColorHex);

  const skinCalib = computeNaturalSkinMaterialCalibration(spec.skinToneHex);

  const skinMaterial = new THREE.MeshPhysicalMaterial({
    color: spec.skinToneHex,
    map: skinTex,
    roughness: skinCalib.roughness,
    metalness: skinCalib.metalness,
    sheen: skinCalib.sheen,
    sheenRoughness: skinCalib.sheenRoughness,
    sheenColor: new THREE.Color(skinCalib.sheenTintHex),
    envMapIntensity: skinCalib.envMapIntensity,
  });

  const headSkinMaterial = new THREE.MeshPhysicalMaterial({
    color: spec.skinToneHex,
    map: skinTex,
    vertexColors: true,
    roughness: skinCalib.roughness - 0.01,
    metalness: skinCalib.metalness,
    sheen: skinCalib.sheen,
    sheenRoughness: skinCalib.sheenRoughness,
    sheenColor: new THREE.Color(skinCalib.sheenTintHex),
    envMapIntensity: skinCalib.envMapIntensity,
  });

  const clothesNormalMap = getClothesNormalMap(4);

  const upperMaterial = new THREE.MeshStandardMaterial({
    color: spec.outfit.upperColorHex,
    map: fabricTex,
    normalMap: clothesNormalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: spec.outfit.upperStyle === 'raincoat' ? 0.42 : 0.86,
    metalness: 0.01,
  });

  const upperAccentMaterial = new THREE.MeshStandardMaterial({
    color: spec.outfit.upperAccentHex,
    normalMap: clothesNormalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.56,
    metalness: 0.08,
  });

  const lowerMaterial = new THREE.MeshStandardMaterial({
    color: spec.outfit.lowerColorHex,
    map: denimTex,
    normalMap: clothesNormalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.88,
    metalness: 0.01,
  });

  const shoeMaterial = new THREE.MeshStandardMaterial({
    color: spec.outfit.shoeColorHex,
    roughness: spec.outfit.footwearStyle === 'dress_shoes' ? 0.34 : 0.58,
    metalness: 0.04,
  });

  const safeHairColor = new THREE.Color(spec.hairColorHex);
  const hairLum = 0.2126 * safeHairColor.r + 0.7152 * safeHairColor.g + 0.0722 * safeHairColor.b;
  if (hairLum < 0.035) {
    safeHairColor.r = Math.max(safeHairColor.r, 0.038);
    safeHairColor.g = Math.max(safeHairColor.g, 0.032);
    safeHairColor.b = Math.max(safeHairColor.b, 0.026);
  }
  const hairMaterial = new THREE.MeshPhysicalMaterial({
    color: safeHairColor,
    map: hairTex,
    roughness: 0.66,
    metalness: 0.02,
    sheen: 0.38,
    sheenRoughness: 0.45,
    sheenColor: safeHairColor.clone().lerp(new THREE.Color(0xffffff), 0.35),
  });

  const eyeMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: irisTex,
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 0.96,
    clearcoatRoughness: 0.04,
  });

  const bindSkinned = (geo: THREE.BufferGeometry, mat: THREE.Material, name: string, shadow = true) => {
    const sm = new THREE.SkinnedMesh(geo, mat);
    sm.name = name;
    sm.castShadow = shadow;
    sm.receiveShadow = true;
    sm.frustumCulled = false; // prevents bone-driven bounding boxes from vanishing during jumps/turns
    sm.bind(skeletonInst.skeleton);
    return sm;
  };

  const bodyMesh = bindSkinned(
    buildAnatomicalBodyGeometry(spec, skeletonInst),
    skinMaterial,
    `${spec.id}_body`
  );
  const headMesh = bindSkinned(
    buildSculptedHeadAndFaceGeometry(spec, skeletonInst),
    headSkinMaterial,
    `${spec.id}_head`
  );
  headMesh.morphTargetDictionary = {};
  FACIAL_MORPH_NAMES.forEach((mName, idx) => {
    headMesh.morphTargetDictionary![mName] = idx;
  });
  headMesh.updateMorphTargets();

  const eyesMesh = bindSkinned(
    buildEyesSkinnedGeometry(spec, skeletonInst),
    eyeMaterial,
    `${spec.id}_eyes`,
    false
  );
  const eyebrowsMesh = bindSkinned(
    buildEyebrowsSkinnedGeometry(spec, skeletonInst),
    hairMaterial,
    `${spec.id}_eyebrows`,
    false
  );
  const hairMesh = bindSkinned(
    buildHairSkinnedGeometry(spec, skeletonInst),
    hairMaterial,
    `${spec.id}_hair`
  );

  const hairDynamicPivot = new THREE.Group();
  hairDynamicPivot.name = `${spec.id}_hair_dynamic_pivot`;
  skeletonInst.bones.Head.add(hairDynamicPivot);
  populateDynamicHairPivot(
    hairDynamicPivot,
    spec.hairStyle,
    hairMaterial,
    spec.proportions.heightScale
  );

  const facialHairGeo = buildFacialHairGeometry(spec, skeletonInst);
  const facialHairMesh = facialHairGeo
    ? bindSkinned(facialHairGeo, hairMaterial, `${spec.id}_facial_hair`, false)
    : null;

  let upperGarmentMesh = bindSkinned(
    buildUpperGarmentGeometry(spec.outfit, spec.proportions, skeletonInst),
    upperMaterial,
    `${spec.id}_upper`
  );
  let lowerGarmentMesh = bindSkinned(
    buildLowerGarmentGeometry(spec.outfit, spec.proportions, skeletonInst),
    lowerMaterial,
    `${spec.id}_lower`
  );
  let footwearMesh = bindSkinned(
    buildFootwearGeometry(spec.outfit, spec.proportions, skeletonInst),
    shoeMaterial,
    `${spec.id}_footwear`
  );

  let uvEmblemMesh: THREE.SkinnedMesh | null = null;
  if (spec.outfit.showUVBackEmblem) {
    const uvTex = getUVEmblemTexture();
    const uvMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: uvTex,
      roughness: 0.4,
      metalness: 0.15,
    });
    uvEmblemMesh = bindSkinned(
      buildUVBackEmblemGeometry(spec.proportions, skeletonInst),
      uvMat,
      `${spec.id}_uv_emblem`,
      false
    );
    rootGroup.add(uvEmblemMesh);
  }

  rootGroup.add(
    bodyMesh,
    headMesh,
    eyesMesh,
    eyebrowsMesh,
    hairMesh,
    upperGarmentMesh,
    lowerGarmentMesh,
    footwearMesh
  );
  if (facialHairMesh) rootGroup.add(facialHairMesh);

  // Accessories attached directly to target bones (Head, Chest, Hips, Forearms/Hands)
  const accessoryGroup = new THREE.Group();
  accessoryGroup.name = `${spec.id}_accessories`;
  const accessoryAttachedObjs: Array<{ parent: THREE.Object3D; child: THREE.Object3D }> = [];

  const attachAccessory = (acc: CharacterAccessoryId | undefined) => {
    for (const pair of accessoryAttachedObjs) {
      pair.parent.remove(pair.child);
      pair.child.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        if (m.material) {
          if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
          else m.material.dispose();
        }
      });
    }
    accessoryAttachedObjs.length = 0;

    if (!acc || acc === 'none') return;
    const h = spec.proportions.heightScale;

    if (acc === 'sunglasses' || acc === 'reading_glasses') {
      const glassGroup = new THREE.Group();
      const frameMat = new THREE.MeshStandardMaterial({
        color: acc === 'sunglasses' ? 0x0f172a : 0x475569,
        roughness: 0.25,
        metalness: 0.75,
      });
      const lensMat = new THREE.MeshPhysicalMaterial({
        color: acc === 'sunglasses' ? 0x020617 : 0xe0f2fe,
        transparent: acc === 'reading_glasses',
        opacity: acc === 'reading_glasses' ? 0.35 : 1,
        roughness: 0.08,
        metalness: acc === 'sunglasses' ? 0.85 : 0.1,
        clearcoat: 1,
      });
      const leftRim = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.022, 0.008), lensMat);
      leftRim.position.set(0.024, 0, 0);
      const rightRim = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.022, 0.008), lensMat);
      rightRim.position.set(-0.024, 0, 0);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.005, 0.007), frameMat);
      bridge.position.set(0, 0.005, 0);
      glassGroup.add(leftRim, rightRim, bridge);
      glassGroup.position.set(0, 0.112 * h, 0.102);
      skeletonInst.bones.Head.add(glassGroup);
      accessoryAttachedObjs.push({ parent: skeletonInst.bones.Head, child: glassGroup });
    } else if (acc === 'safety_hardhat') {
      const hatGroup = new THREE.Group();
      const hatMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.15 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.094, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), hatMat);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.103, 0.106, 0.011, 16), hatMat);
      brim.position.set(0, 0.004, 0.01);
      hatGroup.add(dome, brim);
      hatGroup.position.set(0, 0.102 * h, 0.004);
      skeletonInst.bones.Head.add(hatGroup);
      accessoryAttachedObjs.push({ parent: skeletonInst.bones.Head, child: hatGroup });
    } else if (acc === 'police_cap' || acc === 'baseball_cap') {
      const capGroup = new THREE.Group();
      const capMat = new THREE.MeshStandardMaterial({
        color: acc === 'police_cap' ? 0x0f172a : spec.outfit.upperAccentHex,
        roughness: 0.5,
      });
      const crown =
        acc === 'baseball_cap'
          ? new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), capMat)
          : new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.086, 0.058, 14), capMat);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.116, 0.01, 0.072), capMat);
      visor.position.set(0, -0.012, 0.082);
      capGroup.add(crown, visor);
      if (acc === 'police_cap') {
        const badge = new THREE.Mesh(
          new THREE.CylinderGeometry(0.014, 0.014, 0.006, 8),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.25 })
        );
        badge.rotation.x = Math.PI / 2;
        badge.position.set(0, 0.005, 0.088);
        capGroup.add(badge);
      }
      capGroup.position.set(0, (acc === 'police_cap' ? 0.136 : 0.122) * h, 0.006);
      skeletonInst.bones.Head.add(capGroup);
      accessoryAttachedObjs.push({ parent: skeletonInst.bones.Head, child: capGroup });
    } else if (acc === 'id_badge' || acc === 'stethoscope' || acc === 'knit_scarf' || acc === 'necklace_pendant') {
      if (acc === 'knit_scarf') {
        const scarfGroup = new THREE.Group();
        const scarfMat = new THREE.MeshStandardMaterial({ color: spec.outfit.upperAccentHex, roughness: 0.92 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.022, 8, 16), scarfMat);
        ring.rotation.x = Math.PI / 2;
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.16, 0.022), scarfMat);
        tail.position.set(0.04, -0.08, 0.078);
        scarfGroup.add(ring, tail);
        scarfGroup.position.set(0, 0.02, 0.006);
        skeletonInst.bones.Neck.add(scarfGroup);
        accessoryAttachedObjs.push({ parent: skeletonInst.bones.Neck, child: scarfGroup });
      } else if (acc === 'necklace_pendant') {
        const neckGroup = new THREE.Group();
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.88, roughness: 0.24 });
        const chain = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.003, 6, 16), goldMat);
        chain.rotation.x = Math.PI * 0.45;
        const pendant = new THREE.Mesh(new THREE.OctahedronGeometry(0.011, 0), goldMat);
        pendant.position.set(0, -0.032, 0.066);
        neckGroup.add(chain, pendant);
        neckGroup.position.set(0, 0.11, 0.022);
        skeletonInst.bones.UpperChest.add(neckGroup);
        accessoryAttachedObjs.push({ parent: skeletonInst.bones.UpperChest, child: neckGroup });
      } else {
        const mesh =
          acc === 'id_badge'
            ? new THREE.Mesh(
                new THREE.BoxGeometry(0.045, 0.065, 0.008),
                new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
              )
            : new THREE.Mesh(
                new THREE.TorusGeometry(0.085, 0.01, 8, 16, Math.PI * 1.15),
                new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.65 })
              );
        if (acc === 'id_badge') {
          mesh.position.set(0.085, 0.05, 0.125);
        } else {
          mesh.rotation.x = Math.PI * 0.48;
          mesh.rotation.z = Math.PI;
          mesh.position.set(0, 0.12, 0.015);
        }
        skeletonInst.bones.UpperChest.add(mesh);
        accessoryAttachedObjs.push({ parent: skeletonInst.bones.UpperChest, child: mesh });
      }
    } else if (acc === 'blueprint_tube') {
      const tube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.028, 0.42, 10),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
      );
      tube.position.set(0.11, 0.0, -0.09);
      tube.rotation.z = 0.55;
      skeletonInst.bones.UpperChest.add(tube);
      accessoryAttachedObjs.push({ parent: skeletonInst.bones.UpperChest, child: tube });
    } else if (acc === 'backpack') {
      const packGroup = new THREE.Group();
      const packMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 });
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.13), packMat);
      pack.position.set(0, -0.01, -0.175);
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.04), upperAccentMaterial);
      pocket.position.set(0, -0.07, -0.245);
      packGroup.add(pack, pocket);
      skeletonInst.bones.Chest.add(packGroup);
      accessoryAttachedObjs.push({ parent: skeletonInst.bones.Chest, child: packGroup });
    } else if (acc === 'shoulder_bag') {
      const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.22, 0.18),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 })
      );
      bag.position.set(-0.21, -0.05, 0);
      skeletonInst.bones.Hips.add(bag);
      accessoryAttachedObjs.push({ parent: skeletonInst.bones.Hips, child: bag });
    } else if (acc === 'belt_utility') {
      const beltGroup = new THREE.Group();
      const leather = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.55 });
      const buckleMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.25 });
      const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.158, 0.036, 16), leather);
      strap.scale.z = 0.72;
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.04, 0.018), buckleMat);
      buckle.position.set(0, 0, 0.114);
      beltGroup.add(strap, buckle);
      beltGroup.position.set(0, 0.07 * h, 0);
      skeletonInst.bones.Hips.add(beltGroup);
      accessoryAttachedObjs.push({ parent: skeletonInst.bones.Hips, child: beltGroup });
    } else if (acc === 'watch') {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.033, 0.033, 0.02, 12),
        upperAccentMaterial
      );
      band.position.set(0, -skeletonInst.forearmLength * 0.88, 0);
      skeletonInst.bones.LeftForearm.add(band);
      accessoryAttachedObjs.push({ parent: skeletonInst.bones.LeftForearm, child: band });
    } else if (acc === 'driving_gloves') {
      const gloveMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.52 });
      for (const side of ['Left', 'Right'] as const) {
        const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.07, 0.076), gloveMat);
        cuff.position.set(0, -0.04, 0.004);
        const handBone = skeletonInst.bones[`${side}Hand` as HumanoidBoneName];
        handBone.add(cuff);
        accessoryAttachedObjs.push({ parent: handBone, child: cuff });
      }
    }
  };

  attachAccessory(spec.outfit.accessory);

  let currentOutfitKey = `${spec.outfit.upperStyle}|${spec.outfit.lowerStyle}|${spec.outfit.footwearStyle}|${spec.outfit.accessory ?? 'none'}`;
  let lastShortSleeve =
    spec.outfit.upperStyle === 'tshirt_casual' || spec.outfit.upperStyle === 'work_vest';
  let lastShorts = spec.outfit.lowerStyle === 'athletic_shorts';
  let currentHairStyle: HairStyleId = spec.hairStyle;

  const applyOutfit = (
    outfit: CharacterOutfitConfig,
    skInst: HumanoidSkeletonInstance
  ) => {
    upperMaterial.color.setHex(outfit.upperColorHex);
    upperMaterial.roughness = outfit.upperStyle === 'raincoat' ? 0.42 : 0.86;
    upperAccentMaterial.color.setHex(outfit.upperAccentHex);
    lowerMaterial.color.setHex(outfit.lowerColorHex);
    shoeMaterial.color.setHex(outfit.shoeColorHex);
    shoeMaterial.roughness = outfit.footwearStyle === 'dress_shoes' ? 0.34 : 0.58;
    if (uvEmblemMesh) {
      uvEmblemMesh.visible = outfit.showUVBackEmblem ?? outfit.upperStyle === 'bomber_jacket';
    }

    const nextShortSleeve =
      outfit.upperStyle === 'tshirt_casual' || outfit.upperStyle === 'work_vest';
    const nextShorts = outfit.lowerStyle === 'athletic_shorts';
    if (nextShortSleeve !== lastShortSleeve || nextShorts !== lastShorts) {
      lastShortSleeve = nextShortSleeve;
      lastShorts = nextShorts;
      const oldBody = bodyMesh.geometry;
      bodyMesh.geometry = buildAnatomicalBodyGeometry(spec, skInst, nextShortSleeve, nextShorts);
      oldBody.dispose();
    }

    const nextKey = `${outfit.upperStyle}|${outfit.lowerStyle}|${outfit.footwearStyle}|${outfit.accessory ?? 'none'}`;
    if (nextKey !== currentOutfitKey) {
      currentOutfitKey = nextKey;

      const oldUpper = upperGarmentMesh.geometry;
      upperGarmentMesh.geometry = buildUpperGarmentGeometry(outfit, spec.proportions, skInst);
      oldUpper.dispose();

      const oldLower = lowerGarmentMesh.geometry;
      lowerGarmentMesh.geometry = buildLowerGarmentGeometry(outfit, spec.proportions, skInst);
      oldLower.dispose();

      const oldShoes = footwearMesh.geometry;
      footwearMesh.geometry = buildFootwearGeometry(outfit, spec.proportions, skInst);
      oldShoes.dispose();

      attachAccessory(outfit.accessory);
    }
  };

  const applyHairAndAppearance = (
    patch: { hairStyle?: HairStyleId; hairColorHex?: number },
    skInst: HumanoidSkeletonInstance
  ) => {
    if (typeof patch.hairColorHex === 'number' && Number.isFinite(patch.hairColorHex)) {
      hairMaterial.color.setHex(patch.hairColorHex);
      hairMaterial.sheenColor.copy(hairMaterial.color).lerp(new THREE.Color(0xffffff), 0.35);
    }
    if (patch.hairStyle && patch.hairStyle !== currentHairStyle) {
      currentHairStyle = patch.hairStyle;
      const updatedSpec: HumanAppearanceSpec = { ...spec, hairStyle: patch.hairStyle };
      const oldHair = hairMesh.geometry;
      hairMesh.geometry = buildHairSkinnedGeometry(updatedSpec, skInst);
      oldHair.dispose();
      populateDynamicHairPivot(
        hairDynamicPivot,
        patch.hairStyle,
        hairMaterial,
        spec.proportions.heightScale
      );
    }
  };

  const setExpressionWeights = (weights: Partial<Record<FacialMorphName, number>>) => {
    const influences = headMesh.morphTargetInfluences;
    if (!influences) return;
    for (let i = 0; i < FACIAL_MORPH_NAMES.length; i++) {
      const mName = FACIAL_MORPH_NAMES[i];
      if (weights[mName] !== undefined) {
        influences[i] = THREE.MathUtils.clamp(weights[mName]!, 0, 1);
      }
    }
  };

  const dispose = () => {
    attachAccessory('none');
    skeletonInst.bones.Head.remove(hairDynamicPivot);
    [
      bodyMesh,
      headMesh,
      eyesMesh,
      eyebrowsMesh,
      hairMesh,
      upperGarmentMesh,
      lowerGarmentMesh,
      footwearMesh,
      facialHairMesh,
      uvEmblemMesh,
    ].forEach((m) => {
      if (!m) return;
      m.geometry.dispose();
    });
    skinMaterial.dispose();
    headSkinMaterial.dispose();
    upperMaterial.dispose();
    upperAccentMaterial.dispose();
    lowerMaterial.dispose();
    shoeMaterial.dispose();
    hairMaterial.dispose();
    eyeMaterial.dispose();
    if (uvEmblemMesh && uvEmblemMesh.material instanceof THREE.Material) {
      uvEmblemMesh.material.dispose();
    }
  };

  return {
    rootGroup,
    bodyMesh,
    headMesh,
    eyesMesh,
    upperGarmentMesh,
    lowerGarmentMesh,
    footwearMesh,
    hairMesh,
    hairDynamicPivot,
    eyebrowsMesh,
    facialHairMesh,
    accessoryGroup,
    uvEmblemMesh,
    skinMaterial,
    upperMaterial,
    upperAccentMaterial,
    lowerMaterial,
    shoeMaterial,
    hairMaterial,
    applyOutfit,
    applyHairAndAppearance,
    setExpressionWeights,
    dispose,
  };
}
