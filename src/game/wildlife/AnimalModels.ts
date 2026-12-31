import * as THREE from 'three';
import {
  AnimalBehaviorCode,
  AnimalSpeciesDefinition,
  AnimalSpeciesId,
} from './AnimalSpeciesCatalog';

export interface AnimalAnimBlendState {
  activeBehavior: AnimalBehaviorCode;
  previousBehavior: AnimalBehaviorCode;
  transitionAlpha: number;
  smoothedBodyY: number;
  smoothedPitch: number;
  smoothedRoll: number;
  smoothedNeckX: number;
  smoothedHeadX: number;
  smoothedHeadY: number;
  smoothedWingFlap: number;
  smoothedTailYaw: number;
}

export interface AnimalRigHandles {
  root: THREE.Group;
  speciesId: AnimalSpeciesId;
  locomotion: AnimalSpeciesDefinition['locomotion'];
  rigArchetype: AnimalSpeciesDefinition['rigArchetype'];
  bodyGroup: THREE.Group;
  spinePivot?: THREE.Group;
  neckPivot?: THREE.Group;
  headPivot?: THREE.Group;
  jawPivot?: THREE.Object3D;
  earPivots: THREE.Object3D[];
  legs: THREE.Object3D[];
  lowerLegs: THREE.Object3D[];
  tailPivot?: THREE.Object3D;
  tailTipPivot?: THREE.Object3D;
  trunkPivot?: THREE.Object3D;
  trunkTipPivot?: THREE.Object3D;
  leftWing?: THREE.Object3D;
  rightWing?: THREE.Object3D;
  leftWingTip?: THREE.Object3D;
  rightWingTip?: THREE.Object3D;
  spineSegments: THREE.Object3D[];
  flippers: THREE.Object3D[];
  tentacles: THREE.Object3D[];
  partCount: number;
  animBlend: AnimalAnimBlendState;
}

export interface ExternalAnimalGltfTemplate {
  speciesId: AnimalSpeciesId;
  templateScene: THREE.Group;
  clips: THREE.AnimationClip[];
}

export interface AnimalGltfMetadataSummary {
  nodeName: string;
  speciesId: AnimalSpeciesId;
  archetype: string;
  bonePivots: string[];
  meshCount: number;
  triangleEstimate: number;
}

type SurfacePatternKey =
  | AnimalSpeciesDefinition['surfaceMaterialType']
  | 'spotted_coat'
  | 'striped_coat';

class WildlifeAssetCache {
  private readonly materials = new Map<string, THREE.MeshStandardMaterial>();
  private readonly textures = new Map<string, THREE.DataTexture>();
  private readonly boxGeos = new Map<string, THREE.BoxGeometry>();
  private readonly sphereGeos = new Map<string, THREE.SphereGeometry>();
  private readonly cylGeos = new Map<string, THREE.CylinderGeometry>();
  private readonly coneGeos = new Map<string, THREE.ConeGeometry>();
  private readonly capsuleGeos = new Map<string, THREE.CapsuleGeometry>();
  private readonly externalGltfTemplates = new Map<AnimalSpeciesId, ExternalAnimalGltfTemplate>();

  private getOrCreatePatternTexture(
    patternKey: SurfacePatternKey,
    primaryHex: number,
    secondaryHex: number
  ): THREE.DataTexture {
    const texKey = `${patternKey}_${primaryHex.toString(16)}_${secondaryHex.toString(16)}`;
    const existing = this.textures.get(texKey);
    if (existing) return existing;

    const size = 32;
    const data = new Uint8Array(size * size * 4);
    const c1 = new THREE.Color(primaryHex);
    const c2 = new THREE.Color(secondaryHex);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const hash = (((x * 73856093) ^ (y * 19349663)) >>> 0) % 100;
        let mix = 0;
        let shade = 1.0;

        if (patternKey === 'spotted_coat') {
          const gx = (x % 8) - 4;
          const gy = (y % 8) - 4;
          mix = gx * gx + gy * gy < 5 ? 0.85 : 0;
          shade = 0.92 + (hash / 100) * 0.14;
        } else if (patternKey === 'striped_coat') {
          mix = Math.sin((x + y * 0.6) * 0.65) > 0.35 ? 0.72 : 0;
          shade = 0.92 + (hash / 100) * 0.12;
        } else if (patternKey === 'feathers') {
          const chevron = ((x + (y % 4)) % 6) === 0;
          mix = chevron ? 0.32 : 0;
          shade = 0.9 + ((y % 4) / 4) * 0.14;
        } else if (patternKey === 'scales' || patternKey === 'chitin_shell') {
          const cell = (x + (y % 2) * 2) % 4 === 0 || y % 4 === 0;
          mix = cell ? 0.28 : 0;
          shade = cell ? 0.84 : 1.04;
        } else if (patternKey === 'fur') {
          shade = 0.88 + (hash / 100) * 0.2;
          mix = hash < 14 ? 0.22 : 0;
        } else {
          shade = 0.95 + (hash / 100) * 0.08;
        }

        const r = Math.min(255, Math.max(0, Math.round((c1.r * (1 - mix) + c2.r * mix) * shade * 255)));
        const g = Math.min(255, Math.max(0, Math.round((c1.g * (1 - mix) + c2.g * mix) * shade * 255)));
        const b = Math.min(255, Math.max(0, Math.round((c1.b * (1 - mix) + c2.b * mix) * shade * 255)));
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }

    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    this.textures.set(texKey, tex);
    return tex;
  }

  public getMaterial(
    hex: number,
    roughness = 0.78,
    metalness = 0.04,
    patternKey?: SurfacePatternKey,
    secondaryHex?: number
  ): THREE.MeshStandardMaterial {
    const pat = patternKey ?? 'solid';
    const sec = secondaryHex ?? hex;
    const key = `${hex.toString(16)}_${Math.round(roughness * 100)}_${Math.round(metalness * 100)}_${pat}_${sec.toString(16)}`;
    let mat = this.materials.get(key);
    if (!mat) {
      if (patternKey) {
        const tex = this.getOrCreatePatternTexture(patternKey, hex, sec);
        mat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: tex,
          roughness,
          metalness,
        });
      } else {
        mat = new THREE.MeshStandardMaterial({ color: hex, roughness, metalness });
      }
      this.materials.set(key, mat);
    }
    return mat;
  }

  public getBox(w: number, h: number, d: number): THREE.BoxGeometry {
    const key = `${w}_${h}_${d}`;
    let geo = this.boxGeos.get(key);
    if (!geo) {
      geo = new THREE.BoxGeometry(w, h, d);
      this.boxGeos.set(key, geo);
    }
    return geo;
  }

  public getSphere(r: number, ws = 10, hs = 8): THREE.SphereGeometry {
    const key = `${r}_${ws}_${hs}`;
    let geo = this.sphereGeos.get(key);
    if (!geo) {
      geo = new THREE.SphereGeometry(r, ws, hs);
      this.sphereGeos.set(key, geo);
    }
    return geo;
  }

  public getCylinder(rt: number, rb: number, h: number, segs = 8): THREE.CylinderGeometry {
    const key = `${rt}_${rb}_${h}_${segs}`;
    let geo = this.cylGeos.get(key);
    if (!geo) {
      geo = new THREE.CylinderGeometry(rt, rb, h, segs);
      this.cylGeos.set(key, geo);
    }
    return geo;
  }

  public getCone(r: number, h: number, segs = 7): THREE.ConeGeometry {
    const key = `${r}_${h}_${segs}`;
    let geo = this.coneGeos.get(key);
    if (!geo) {
      geo = new THREE.ConeGeometry(r, h, segs);
      this.coneGeos.set(key, geo);
    }
    return geo;
  }

  public getCapsule(r: number, len: number, capSegs = 4, radSegs = 8): THREE.CapsuleGeometry {
    const key = `${r}_${len}_${capSegs}_${radSegs}`;
    let geo = this.capsuleGeos.get(key);
    if (!geo) {
      geo = new THREE.CapsuleGeometry(r, len, capSegs, radSegs);
      this.capsuleGeos.set(key, geo);
    }
    return geo;
  }

  public registerExternalGltfTemplate(template: ExternalAnimalGltfTemplate): void {
    this.externalGltfTemplates.set(template.speciesId, template);
  }

  public getExternalGltfTemplate(speciesId: AnimalSpeciesId): ExternalAnimalGltfTemplate | undefined {
    return this.externalGltfTemplates.get(speciesId);
  }

  public getStats(): {
    cachedMaterials: number;
    cachedTextures: number;
    cachedGeometries: number;
    externalGltfCount: number;
  } {
    return {
      cachedMaterials: this.materials.size,
      cachedTextures: this.textures.size,
      cachedGeometries:
        this.boxGeos.size +
        this.sphereGeos.size +
        this.cylGeos.size +
        this.coneGeos.size +
        this.capsuleGeos.size,
      externalGltfCount: this.externalGltfTemplates.size,
    };
  }

  public disposeAll(): void {
    this.materials.forEach((m) => m.dispose());
    this.textures.forEach((t) => t.dispose());
    this.boxGeos.forEach((g) => g.dispose());
    this.sphereGeos.forEach((g) => g.dispose());
    this.cylGeos.forEach((g) => g.dispose());
    this.coneGeos.forEach((g) => g.dispose());
    this.capsuleGeos.forEach((g) => g.dispose());
    this.materials.clear();
    this.textures.clear();
    this.boxGeos.clear();
    this.sphereGeos.clear();
    this.cylGeos.clear();
    this.coneGeos.clear();
    this.capsuleGeos.clear();
    this.externalGltfTemplates.clear();
  }
}

export const sharedWildlifeAssetCache = new WildlifeAssetCache();

export function registerExternalAnimalGltf(
  speciesId: AnimalSpeciesId,
  templateScene: THREE.Group,
  clips: THREE.AnimationClip[] = []
): void {
  sharedWildlifeAssetCache.registerExternalGltfTemplate({
    speciesId,
    templateScene,
    clips,
  });
}

function createJointedLimb(
  parent: THREE.Object3D,
  upperGeo: THREE.BufferGeometry,
  lowerGeo: THREE.BufferGeometry,
  footGeo: THREE.BufferGeometry,
  matUpper: THREE.Material,
  matFoot: THREE.Material,
  x: number,
  topY: number,
  z: number,
  upperLen: number,
  lowerLen: number,
  lowerOut: THREE.Object3D[]
): THREE.Group {
  const upperPivot = new THREE.Group();
  upperPivot.name = `Bone_LimbUpper_${x >= 0 ? 'L' : 'R'}_${z >= 0 ? 'F' : 'R'}`;
  upperPivot.position.set(x, topY, z);

  const upperMesh = new THREE.Mesh(upperGeo, matUpper);
  upperMesh.position.y = -upperLen * 0.5;
  upperPivot.add(upperMesh);

  const kneePivot = new THREE.Group();
  kneePivot.name = `Bone_Knee_${x >= 0 ? 'L' : 'R'}_${z >= 0 ? 'F' : 'R'}`;
  kneePivot.position.y = -upperLen;
  const lowerMesh = new THREE.Mesh(lowerGeo, matUpper);
  lowerMesh.position.y = -lowerLen * 0.5;
  kneePivot.add(lowerMesh);

  const footMesh = new THREE.Mesh(footGeo, matFoot);
  footMesh.position.set(0, -lowerLen - 0.02, 0.02);
  kneePivot.add(footMesh);

  upperPivot.add(kneePivot);
  lowerOut.push(kneePivot);
  parent.add(upperPivot);
  return upperPivot;
}

function attachRealisticEyes(
  headPivot: THREE.Group,
  matEyeSclera: THREE.Material,
  matIris: THREE.Material,
  eyeRadius: number,
  offsetX: number,
  offsetY: number,
  offsetZ: number
): void {
  const scleraGeo = sharedWildlifeAssetCache.getSphere(eyeRadius, 7, 6);
  const irisGeo = sharedWildlifeAssetCache.getSphere(eyeRadius * 0.62, 6, 5);
  for (const sign of [1, -1]) {
    const sclera = new THREE.Mesh(scleraGeo, matEyeSclera);
    sclera.position.set(sign * offsetX, offsetY, offsetZ);
    const iris = new THREE.Mesh(irisGeo, matIris);
    iris.position.set(sign * (offsetX + eyeRadius * 0.34), offsetY, offsetZ + eyeRadius * 0.32);
    headPivot.add(sclera, iris);
  }
}

function selectVariantHex(spec: AnimalSpeciesDefinition, coatVariantSeed: number): number {
  if (spec.coatVariantsHex.length > 0) {
    return spec.coatVariantsHex[Math.abs(coatVariantSeed) % spec.coatVariantsHex.length];
  }
  return spec.primaryHex;
}

/**
 * Builds distinct, multi-part, anatomically proportional 3D rigs across all 46 Phase 56 species
 * using cached patterned PBR materials, curved capsules/spheres/cones, eyes, ears/horns/muzzles/beaks,
 * and standard hierarchical bone pivots ready for smooth keyframe & procedural animation.
 */
export function buildSpeciesAnimalRig(
  spec: AnimalSpeciesDefinition,
  scaleFactor = 1.0,
  coatVariantSeed = 0
): AnimalRigHandles {
  const root = new THREE.Group();
  root.name = `animal_rig_${spec.id}`;

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'Root';
  root.add(bodyGroup);

  const spinePivot = new THREE.Group();
  spinePivot.name = 'Spine';
  bodyGroup.add(spinePivot);

  const primaryHex = selectVariantHex(spec, coatVariantSeed);
  const surfacePattern: SurfacePatternKey =
    spec.patternType === 'spotted'
      ? 'spotted_coat'
      : spec.patternType === 'striped'
      ? 'striped_coat'
      : spec.surfaceMaterialType;

  const baseRough =
    spec.surfaceMaterialType === 'smooth_skin'
      ? spec.locomotion === 'aquatic' || spec.scientificGroup === 'amphibian'
        ? 0.28
        : 0.78
      : spec.surfaceMaterialType === 'scales' || spec.surfaceMaterialType === 'chitin_shell'
      ? 0.45
      : spec.surfaceMaterialType === 'feathers'
      ? 0.76
      : 0.86;

  const matPrimary = sharedWildlifeAssetCache.getMaterial(
    primaryHex,
    baseRough,
    spec.patternType === 'iridescent' ? 0.22 : 0.04,
    surfacePattern,
    spec.secondaryHex
  );
  const matSecondary = sharedWildlifeAssetCache.getMaterial(
    spec.secondaryHex,
    Math.min(0.92, baseRough + 0.04),
    0.04,
    spec.surfaceMaterialType,
    primaryHex
  );
  const matAccent = sharedWildlifeAssetCache.getMaterial(spec.accentHex, 0.56, 0.08);
  const matEyeSclera = sharedWildlifeAssetCache.getMaterial(0xf8fafc, 0.22, 0.02);
  const matIris = sharedWildlifeAssetCache.getMaterial(0x090d16, 0.12, 0.1);
  const matHoof = sharedWildlifeAssetCache.getMaterial(0x1c1917, 0.44, 0.06);

  const legs: THREE.Object3D[] = [];
  const lowerLegs: THREE.Object3D[] = [];
  const earPivots: THREE.Object3D[] = [];
  const spineSegments: THREE.Object3D[] = [];
  const flippers: THREE.Object3D[] = [];
  const tentacles: THREE.Object3D[] = [];

  let neckPivot: THREE.Group | undefined;
  let headPivot: THREE.Group | undefined;
  let jawPivot: THREE.Object3D | undefined;
  let tailPivot: THREE.Object3D | undefined;
  let tailTipPivot: THREE.Object3D | undefined;
  let trunkPivot: THREE.Object3D | undefined;
  let trunkTipPivot: THREE.Object3D | undefined;
  let leftWing: THREE.Object3D | undefined;
  let rightWing: THREE.Object3D | undefined;
  let leftWingTip: THREE.Object3D | undefined;
  let rightWingTip: THREE.Object3D | undefined;

  const externalGltf = sharedWildlifeAssetCache.getExternalGltfTemplate(spec.id);
  if (externalGltf) {
    const cloned = externalGltf.templateScene.clone(true);
    spinePivot.add(cloned);
  }

  switch (spec.rigArchetype) {
    case 'elephant': {
      // Barrel thorax + sloped hindquarters + domed cranium + fan ears + curved articulated trunk + tusks
      const ribcage = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(0.68, 12, 10), matPrimary);
      ribcage.scale.set(0.92, 0.96, 1.48);
      ribcage.position.set(0, 1.54, 0);
      spinePivot.add(ribcage);

      const rump = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(0.56, 10, 8), matPrimary);
      rump.scale.set(0.9, 0.95, 1.05);
      rump.position.set(0, 1.48, -0.68);
      spinePivot.add(rump);

      neckPivot = new THREE.Group();
      neckPivot.name = 'Neck';
      neckPivot.position.set(0, 1.76, 0.88);
      spinePivot.add(neckPivot);

      headPivot = new THREE.Group();
      headPivot.name = 'Head';
      headPivot.position.set(0, 0.08, 0.25);
      neckPivot.add(headPivot);

      const cranium = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(0.45, 12, 10), matPrimary);
      cranium.scale.set(0.95, 1.06, 0.96);
      headPivot.add(cranium);

      attachRealisticEyes(headPivot, matEyeSclera, matIris, 0.045, 0.34, 0.08, 0.26);

      const earGeo = sharedWildlifeAssetCache.getSphere(0.38, 9, 7);
      for (const sign of [1, -1]) {
        const ear = new THREE.Group();
        ear.position.set(sign * 0.44, 0.06, -0.06);
        const earMesh = new THREE.Mesh(earGeo, matSecondary);
        earMesh.scale.set(0.16, 1.08, 0.78);
        ear.rotation.y = sign * 0.32;
        ear.add(earMesh);
        earPivots.push(ear);
        headPivot.add(ear);
      }

      const tuskGeo = sharedWildlifeAssetCache.getCone(0.058, 0.72, 8);
      for (const sign of [1, -1]) {
        const tusk = new THREE.Mesh(tuskGeo, matAccent);
        tusk.position.set(sign * 0.21, -0.22, 0.48);
        tusk.rotation.x = Math.PI * 0.36;
        headPivot.add(tusk);
      }

      trunkPivot = new THREE.Group();
      trunkPivot.name = 'Trunk';
      trunkPivot.position.set(0, -0.14, 0.4);
      const tUpper = new THREE.Mesh(sharedWildlifeAssetCache.getCylinder(0.13, 0.095, 0.78, 9), matPrimary);
      tUpper.position.set(0, -0.36, 0.08);
      tUpper.rotation.x = -0.22;
      trunkPivot.add(tUpper);

      trunkTipPivot = new THREE.Group();
      trunkTipPivot.position.set(0, -0.74, 0.17);
      const tLower = new THREE.Mesh(sharedWildlifeAssetCache.getCylinder(0.09, 0.052, 0.5, 8), matPrimary);
      tLower.position.set(0, -0.24, 0.06);
      tLower.rotation.x = 0.34;
      trunkTipPivot.add(tLower);
      trunkPivot.add(trunkTipPivot);
      headPivot.add(trunkPivot);

      tailPivot = new THREE.Group();
      tailPivot.name = 'TailBase';
      tailPivot.position.set(0, 1.56, -1.16);
      const tMesh = new THREE.Mesh(sharedWildlifeAssetCache.getCylinder(0.036, 0.025, 0.74, 6), matSecondary);
      tMesh.position.y = -0.36;
      const tuft = new THREE.Mesh(sharedWildlifeAssetCache.getCone(0.055, 0.14, 6), matHoof);
      tuft.position.y = -0.74;
      tailPivot.add(tMesh, tuft);
      spinePivot.add(tailPivot);

      const uLeg = sharedWildlifeAssetCache.getCylinder(0.17, 0.145, 0.56, 9);
      const lLeg = sharedWildlifeAssetCache.getCylinder(0.145, 0.135, 0.5, 9);
      const fGeo = sharedWildlifeAssetCache.getCylinder(0.155, 0.16, 0.08, 9);
      for (const [lx, lz] of [
        [0.34, 0.56],
        [-0.34, 0.56],
        [0.34, -0.64],
        [-0.34, -0.64],
      ]) {
        legs.push(createJointedLimb(spinePivot, uLeg, lLeg, fGeo, matPrimary, matHoof, lx, 1.08, lz, 0.55, 0.49, lowerLegs));
      }
      break;
    }

    case 'giraffe': {
      // Sloped back, long articulated neck + ossicone horns + slender long jointed legs
      const torso = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(0.42, 10, 8), matPrimary);
      torso.scale.set(0.82, 0.88, 1.55);
      torso.position.set(0, 1.38, 0);
      torso.rotation.x = -0.18;
      spinePivot.add(torso);

      neckPivot = new THREE.Group();
      neckPivot.name = 'Neck';
      neckPivot.position.set(0, 1.58, 0.48);
      const neckGeo = sharedWildlifeAssetCache.getCylinder(0.11, 0.18, 1.42, 9);
      const neckMesh = new THREE.Mesh(neckGeo, matPrimary);
      neckMesh.position.set(0, 0.68, 0.14);
      neckMesh.rotation.x = 0.22;
      const maneMesh = new THREE.Mesh(sharedWildlifeAssetCache.getBox(0.05, 1.36, 0.08), matSecondary);
      maneMesh.position.set(0, 0.7, -0.02);
      maneMesh.rotation.x = 0.22;
      neckPivot.add(neckMesh, maneMesh);
      spinePivot.add(neckPivot);

      headPivot = new THREE.Group();
      headPivot.name = 'Head';
      headPivot.position.set(0, 1.36, 0.3);
      neckPivot.add(headPivot);

      const skull = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(0.14, 9, 7), matPrimary);
      skull.scale.set(0.82, 0.85, 1.45);
      const muzzle = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(0.09, 8, 6), matAccent);
      muzzle.scale.set(0.85, 0.75, 1.15);
      muzzle.position.set(0, -0.03, 0.2);
      headPivot.add(skull, muzzle);
      attachRealisticEyes(headPivot, matEyeSclera, matIris, 0.03, 0.1, 0.04, 0.08);

      const ossGeo = sharedWildlifeAssetCache.getCylinder(0.02, 0.025, 0.16, 6);
      for (const sign of [1, -1]) {
        const oss = new THREE.Mesh(ossGeo, matSecondary);
        oss.position.set(sign * 0.06, 0.16, -0.04);
        const ear = new THREE.Mesh(sharedWildlifeAssetCache.getCone(0.035, 0.12, 5), matPrimary);
        ear.position.set(sign * 0.11, 0.06, -0.09);
        ear.rotation.z = -sign * 0.9;
        earPivots.push(ear);
        headPivot.add(oss, ear);
      }

      tailPivot = new THREE.Group();
      tailPivot.name = 'TailBase';
      tailPivot.position.set(0, 1.32, -0.62);
      const tMesh = new THREE.Mesh(sharedWildlifeAssetCache.getCylinder(0.025, 0.018, 0.56, 6), matPrimary);
      tMesh.position.y = -0.28;
      const tuft = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(0.045, 6, 5), matHoof);
      tuft.position.y = -0.58;
      tailPivot.add(tMesh, tuft);
      spinePivot.add(tailPivot);

      const uLeg = sharedWildlifeAssetCache.getCylinder(0.075, 0.058, 0.62, 8);
      const lLeg = sharedWildlifeAssetCache.getCylinder(0.055, 0.042, 0.62, 8);
      const fGeo = sharedWildlifeAssetCache.getCylinder(0.052, 0.056, 0.05, 8);
      for (const [lx, topY, lz] of [
        [0.2, 1.24, 0.44],
        [-0.2, 1.24, 0.44],
        [0.2, 1.12, -0.44],
        [-0.2, 1.12, -0.44],
      ]) {
        legs.push(createJointedLimb(spinePivot, uLeg, lLeg, fGeo, matPrimary, matHoof, lx, topY, lz, 0.6, 0.6, lowerLegs));
      }
      break;
    }

    case 'quadruped': {
      const isHorse = spec.id === 'horse';
      const isCow = spec.id === 'cattle';
      const isBear = spec.id === 'bear';
      const isWolf = spec.id === 'wolf';
      const isPig = spec.id === 'pig';
      const isBoar = spec.id === 'wild_boar';
      const isSheep = spec.id === 'sheep';
      const isGoat = spec.id === 'goat';
      const isDeer = spec.id === 'deer';
      const isMonkey = spec.id === 'monkey';

      const bodyW = isBear ? 0.54 : isCow ? 0.52 : isSheep || isPig ? 0.42 : isHorse ? 0.44 : isBoar ? 0.36 : 0.25;
      const bodyH = isBear ? 0.52 : isCow ? 0.54 : isHorse ? 0.5 : isSheep || isPig ? 0.36 : 0.27;
      const bodyL = isHorse ? 1.28 : isCow ? 1.24 : isBear ? 1.15 : isDeer ? 0.96 : isWolf ? 0.86 : isPig || isBoar ? 0.74 : 0.58;
      const legLen = isHorse ? 0.76 : isDeer ? 0.62 : isCow ? 0.62 : isBear ? 0.48 : isWolf ? 0.46 : isGoat || isSheep ? 0.44 : isPig || isBoar ? 0.26 : 0.28;
      const bodyY = legLen + bodyH * 0.46;

      // Sculpted organic ribcage + hindquarters
      const chest = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(bodyH * 0.54, 12, 10), matPrimary);
      chest.scale.set((bodyW / bodyH) * 0.95, 1.0, (bodyL / bodyH) * 0.52);
      chest.position.set(0, bodyY, bodyL * 0.14);
      spinePivot.add(chest);

      const pelvis = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(bodyH * 0.5, 10, 8), matPrimary);
      pelvis.scale.set((bodyW / bodyH) * 0.9, 0.96, (bodyL / bodyH) * 0.42);
      pelvis.position.set(0, bodyY - 0.01, -bodyL * 0.2);
      spinePivot.add(pelvis);

      if (isBear) {
        const shoulderHump = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(bodyW * 0.34, 8, 6), matPrimary);
        shoulderHump.position.set(0, bodyY + bodyH * 0.34, bodyL * 0.24);
        spinePivot.add(shoulderHump);
      } else if (isCow) {
        const patch = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(bodyH * 0.52, 9, 7), matSecondary);
        patch.scale.set((bodyW / bodyH) * 0.96, 0.72, 0.65);
        patch.position.set(0.02, bodyY + 0.04, -0.02);
        spinePivot.add(patch);
      } else if (isSheep) {
        const fleece = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(bodyH * 0.6, 10, 8), matPrimary);
        fleece.scale.set(1.12, 1.05, 1.38);
        fleece.position.set(0, bodyY + 0.02, 0);
        spinePivot.add(fleece);
      }

      neckPivot = new THREE.Group();
      neckPivot.name = 'Neck';
      neckPivot.position.set(0, bodyY + bodyH * 0.26, bodyL * 0.42);
      spinePivot.add(neckPivot);

      const neckLen = isHorse ? 0.5 : isDeer ? 0.4 : isCow ? 0.34 : isGoat ? 0.3 : 0.22;
      const neckRadius = bodyW * 0.26;
      const neckMesh = new THREE.Mesh(
        sharedWildlifeAssetCache.getCylinder(neckRadius * 0.82, neckRadius * 1.1, neckLen, 8),
        matPrimary
      );
      neckMesh.position.set(0, neckLen * 0.42, 0.06);
      neckMesh.rotation.x = 0.28;
      neckPivot.add(neckMesh);

      if (isHorse) {
        const mane = new THREE.Mesh(sharedWildlifeAssetCache.getBox(0.06, neckLen * 0.92, 0.14), matSecondary);
        mane.position.set(0, neckLen * 0.46, -0.06);
        mane.rotation.x = 0.28;
        neckPivot.add(mane);
      }

      headPivot = new THREE.Group();
      headPivot.name = 'Head';
      headPivot.position.set(0, neckLen * 0.82, 0.14);
      neckPivot.add(headPivot);

      const skullR = Math.max(0.09, bodyW * 0.32);
      const skull = new THREE.Mesh(
        sharedWildlifeAssetCache.getSphere(skullR, 10, 8),
        isSheep ? matAccent : matPrimary
      );
      skull.scale.set(0.88, 0.85, isHorse ? 1.48 : isWolf || isDeer ? 1.25 : 1.05);
      headPivot.add(skull);

      // Tapered muzzle/snout + dark nose + realistic eyes
      const muzzle = new THREE.Mesh(
        sharedWildlifeAssetCache.getSphere(skullR * 0.56, 8, 6),
        isPig || isBoar || spec.id === 'fox' ? matSecondary : isSheep ? matAccent : matPrimary
      );
      muzzle.scale.set(0.84, 0.72, 1.15);
      muzzle.position.set(0, -skullR * 0.2, skullR * (isHorse ? 1.3 : 1.0));
      headPivot.add(muzzle);

      const nose = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(skullR * 0.18, 6, 5), matHoof);
      nose.position.set(0, -skullR * 0.12, skullR * (isHorse ? 1.75 : 1.42));
      headPivot.add(nose);

      jawPivot = new THREE.Mesh(sharedWildlifeAssetCache.getBox(skullR * 0.6, skullR * 0.25, skullR * 0.7), matSecondary);
      jawPivot.position.set(0, -skullR * 0.42, skullR * 0.72);
      headPivot.add(jawPivot);

      attachRealisticEyes(
        headPivot,
        matEyeSclera,
        matIris,
        skullR * 0.18,
        skullR * 0.58,
        skullR * 0.24,
        skullR * 0.52
      );

      // Species headgear & articulated ears
      if (isDeer && (coatVariantSeed & 1) === 0) {
        for (const sign of [1, -1]) {
          const ant = new THREE.Group();
          ant.position.set(sign * 0.08, skullR * 0.8, -0.02);
          const beam = new THREE.Mesh(sharedWildlifeAssetCache.getCylinder(0.015, 0.022, 0.34, 6), matSecondary);
          beam.position.y = 0.16;
          beam.rotation.z = -sign * 0.34;
          const tine = new THREE.Mesh(sharedWildlifeAssetCache.getCone(0.014, 0.14, 5), matSecondary);
          tine.position.set(sign * 0.05, 0.22, 0.06);
          tine.rotation.x = 0.55;
          ant.add(beam, tine);
          headPivot.add(ant);
        }
      } else if (isCow || isGoat) {
        const hornGeo = sharedWildlifeAssetCache.getCone(0.036, isGoat ? 0.3 : 0.22, 7);
        for (const sign of [1, -1]) {
          const h = new THREE.Mesh(hornGeo, matHoof);
          h.position.set(sign * skullR * 0.68, skullR * 0.72, -0.02);
          h.rotation.set(-0.42, 0, -sign * 0.36);
          headPivot.add(h);
        }
      } else if (isBoar) {
        const tuskGeo = sharedWildlifeAssetCache.getCone(0.02, 0.11, 5);
        for (const sign of [1, -1]) {
          const tusk = new THREE.Mesh(tuskGeo, matAccent);
          tusk.position.set(sign * 0.075, -0.04, skullR * 1.18);
          tusk.rotation.set(-0.3, 0, -sign * 0.45);
          headPivot.add(tusk);
        }
      }

      for (const sign of [1, -1]) {
        const earGeo = isMonkey || isBear
          ? sharedWildlifeAssetCache.getSphere(skullR * 0.28, 7, 6)
          : sharedWildlifeAssetCache.getCone(skullR * 0.28, skullR * 0.62, 6);
        const ear = new THREE.Mesh(earGeo, isMonkey || isWolf ? matSecondary : matPrimary);
        ear.position.set(sign * skullR * 0.64, skullR * 0.72, -skullR * 0.22);
        ear.rotation.z = -sign * (isPig ? 0.85 : isDogOrGoat(spec.id) ? 0.45 : 0.18);
        earPivots.push(ear);
        headPivot.add(ear);
      }

      tailPivot = new THREE.Group();
      tailPivot.name = 'TailBase';
      tailPivot.position.set(0, bodyY + bodyH * 0.2, -bodyL * 0.46);
      const isLongTail = isHorse || isMonkey || spec.id === 'fox' || spec.id === 'cat' || isWolf || isCow;
      const tailLen = isLongTail ? bodyL * 0.46 : 0.16;
      const tailGeo = sharedWildlifeAssetCache.getCylinder(
        spec.id === 'fox' || isWolf ? 0.055 : 0.032,
        spec.id === 'fox' ? 0.07 : 0.022,
        tailLen,
        7
      );
      const tailMesh = new THREE.Mesh(
        tailGeo,
        spec.id === 'fox' || spec.id === 'deer' || isHorse ? matSecondary : matPrimary
      );
      tailMesh.position.y = -tailLen * 0.48;
      tailPivot.add(tailMesh);
      tailPivot.rotation.x = isWolf || spec.id === 'fox' ? 0.55 : isPig ? 1.15 : 0.25;
      spinePivot.add(tailPivot);

      const uLen = legLen * 0.52;
      const lLen = legLen * 0.48;
      const rLeg = Math.max(0.024, bodyW * 0.14);
      const uGeo = sharedWildlifeAssetCache.getCylinder(rLeg * 1.15, rLeg * 0.88, uLen, 8);
      const lGeo = sharedWildlifeAssetCache.getCylinder(rLeg * 0.85, rLeg * 0.68, lLen, 8);
      const fGeo = sharedWildlifeAssetCache.getSphere(rLeg * 0.9, 6, 5);
      for (const [lx, lz] of [
        [bodyW * 0.34, bodyL * 0.3],
        [-bodyW * 0.34, bodyL * 0.3],
        [bodyW * 0.34, -bodyL * 0.3],
        [-bodyW * 0.34, -bodyL * 0.3],
      ]) {
        legs.push(
          createJointedLimb(
            spinePivot,
            uGeo,
            lGeo,
            fGeo,
            isSheep ? matAccent : matPrimary,
            matHoof,
            lx,
            legLen,
            lz,
            uLen,
            lLen,
            lowerLegs
          )
        );
      }
      break;
    }

    case 'small_hopper': {
      const isRabbit = spec.id === 'rabbit';
      const torso = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(0.15, 10, 8), matPrimary);
      torso.scale.set(0.86, 0.92, 1.38);
      torso.position.set(0, 0.17, 0);
      spinePivot.add(torso);

      headPivot = new THREE.Group();
      headPivot.name = 'Head';
      headPivot.position.set(0, 0.26, 0.18);
      spinePivot.add(headPivot);

      const head = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(0.095, 9, 7), matPrimary);
      head.scale.set(0.92, 0.9, 1.15);
      headPivot.add(head);

      const nose = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(0.022, 6, 5), matAccent);
      nose.position.set(0, -0.01, 0.105);
      headPivot.add(nose);
      attachRealisticEyes(headPivot, matEyeSclera, matIris, 0.022, 0.062, 0.028, 0.055);

      const earGeo = isRabbit
        ? sharedWildlifeAssetCache.getCapsule(0.022, 0.14, 3, 6)
        : sharedWildlifeAssetCache.getCone(0.026, 0.05, 5);
      for (const sign of [1, -1]) {
        const ear = new THREE.Mesh(earGeo, isRabbit ? matSecondary : matPrimary);
        ear.position.set(sign * 0.044, isRabbit ? 0.15 : 0.09, -0.02);
        ear.rotation.z = -sign * 0.16;
        earPivots.push(ear);
        headPivot.add(ear);
      }

      tailPivot = new THREE.Group();
      tailPivot.name = 'TailBase';
      tailPivot.position.set(0, 0.16, -0.2);
      const tailMesh = new THREE.Mesh(
        isRabbit
          ? sharedWildlifeAssetCache.getSphere(0.055, 7, 5)
          : sharedWildlifeAssetCache.getCapsule(0.045, 0.22, 4, 6),
        isRabbit ? matSecondary : matPrimary
      );
      if (!isRabbit) {
        tailMesh.position.set(0, 0.14, -0.06);
        tailMesh.rotation.x = 0.45;
      }
      tailPivot.add(tailMesh);
      spinePivot.add(tailPivot);

      const uGeo = sharedWildlifeAssetCache.getCylinder(0.03, 0.024, 0.075, 6);
      const lGeo = sharedWildlifeAssetCache.getCylinder(0.022, 0.018, 0.065, 6);
      const fGeo = sharedWildlifeAssetCache.getBox(0.04, 0.022, 0.075);
      for (const [lx, lz] of [
        [0.085, 0.11],
        [-0.085, 0.11],
        [0.095, -0.11],
        [-0.095, -0.11],
      ]) {
        legs.push(createJointedLimb(spinePivot, uGeo, lGeo, fGeo, matPrimary, matSecondary, lx, 0.125, lz, 0.07, 0.055, lowerLegs));
      }
      break;
    }

    case 'avian_soar':
    case 'avian_ground':
    case 'waterfowl': {
      const isWaterfowl = spec.rigArchetype === 'waterfowl';
      const isHeron = spec.id === 'heron';
      const isPeacock = spec.id === 'peacock';
      const isRaptor = spec.id === 'eagle' || spec.id === 'hawk' || spec.id === 'owl';
      const bodyLen = isHeron || isPeacock ? 0.46 : isWaterfowl ? 0.42 : isRaptor ? 0.4 : 0.28;
      const bodyR = isHeron ? 0.12 : isWaterfowl ? 0.14 : isRaptor ? 0.14 : 0.09;
      const legH = isHeron ? 0.36 : isPeacock ? 0.22 : isRaptor ? 0.16 : 0.11;
      const bodyY = legH + bodyR * 0.85;

      const torso = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(bodyR, 10, 8), matPrimary);
      torso.scale.set(0.95, 0.92, bodyLen / (bodyR * 2));
      torso.position.set(0, bodyY, 0);
      spinePivot.add(torso);

      const breast = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(bodyR * 0.82, 8, 6), matSecondary);
      breast.scale.set(0.85, 0.85, 1.05);
      breast.position.set(0, bodyY - 0.02, bodyLen * 0.22);
      spinePivot.add(breast);

      neckPivot = new THREE.Group();
      neckPivot.name = 'Neck';
      neckPivot.position.set(0, bodyY + bodyR * 0.45, bodyLen * 0.36);
      spinePivot.add(neckPivot);

      const neckH = isHeron ? 0.34 : spec.id === 'goose' || isPeacock ? 0.22 : 0.08;
      const neckMesh = new THREE.Mesh(sharedWildlifeAssetCache.getCylinder(bodyR * 0.34, bodyR * 0.45, neckH, 7), matPrimary);
      neckMesh.position.set(0, neckH * 0.5, 0.03);
      neckPivot.add(neckMesh);

      headPivot = new THREE.Group();
      headPivot.name = 'Head';
      headPivot.position.set(0, neckH, 0.05);
      neckPivot.add(headPivot);

      const head = new THREE.Mesh(
        sharedWildlifeAssetCache.getSphere(bodyR * 0.62, 9, 7),
        spec.id === 'duck' || spec.id === 'parrot' || isPeacock ? matPrimary : matSecondary
      );
      headPivot.add(head);

      const beakLen = isHeron ? 0.2 : isWaterfowl ? 0.12 : isRaptor ? 0.095 : 0.075;
      const beak = new THREE.Mesh(
        sharedWildlifeAssetCache.getCone(bodyR * 0.24, beakLen, 6),
        matAccent
      );
      beak.rotation.x = isRaptor ? Math.PI * 0.62 : Math.PI * 0.5;
      beak.position.set(0, -0.008, bodyR * 0.58 + beakLen * 0.4);
      headPivot.add(beak);
      attachRealisticEyes(headPivot, matEyeSclera, matIris, bodyR * 0.13, bodyR * 0.42, bodyR * 0.12, bodyR * 0.28);

      if (spec.id === 'chicken') {
        const comb = new THREE.Mesh(sharedWildlifeAssetCache.getBox(0.025, 0.05, 0.08), matAccent);
        comb.position.set(0, bodyR * 0.65, 0);
        headPivot.add(comb);
      } else if (spec.id === 'owl') {
        for (const sign of [1, -1]) {
          const tuft = new THREE.Mesh(sharedWildlifeAssetCache.getCone(0.02, 0.07, 4), matSecondary);
          tuft.position.set(sign * 0.05, bodyR * 0.55, -0.01);
          tuft.rotation.z = -sign * 0.25;
          headPivot.add(tuft);
        }
      }

      // Two-segment articulated primary + outer wings
      const wingSpanHalf = isRaptor || isHeron ? 0.46 : spec.id === 'seagull' || spec.id === 'goose' ? 0.38 : 0.24;
      const innerGeo = sharedWildlifeAssetCache.getBox(wingSpanHalf * 0.6, 0.028, bodyLen * 0.52);
      const outerGeo = sharedWildlifeAssetCache.getBox(wingSpanHalf * 0.5, 0.022, bodyLen * 0.38);

      for (const side of ['L', 'R'] as const) {
        const sign = side === 'L' ? 1 : -1;
        const wInner = new THREE.Group();
        wInner.name = side === 'L' ? 'LeftWing' : 'RightWing';
        wInner.position.set(sign * bodyR * 0.8, bodyY + 0.02, 0.02);
        const mIn = new THREE.Mesh(innerGeo, matPrimary);
        mIn.position.x = sign * wingSpanHalf * 0.3;
        wInner.add(mIn);

        const wTip = new THREE.Group();
        wTip.name = side === 'L' ? 'LeftWingTip' : 'RightWingTip';
        wTip.position.x = sign * wingSpanHalf * 0.58;
        const mOut = new THREE.Mesh(outerGeo, matSecondary);
        mOut.position.x = sign * wingSpanHalf * 0.24;
        wTip.add(mOut);
        wInner.add(wTip);
        spinePivot.add(wInner);

        if (side === 'L') {
          leftWing = wInner;
          leftWingTip = wTip;
        } else {
          rightWing = wInner;
          rightWingTip = wTip;
        }
      }

      tailPivot = new THREE.Group();
      tailPivot.name = 'TailBase';
      tailPivot.position.set(0, bodyY + 0.01, -bodyLen * 0.46);
      const tailGeo = isPeacock
        ? sharedWildlifeAssetCache.getCylinder(0.32, 0.06, 0.72, 7)
        : sharedWildlifeAssetCache.getBox(bodyR * 1.15, 0.025, bodyLen * 0.48);
      const tailMesh = new THREE.Mesh(tailGeo, isPeacock ? matAccent : matSecondary);
      if (isPeacock) {
        tailMesh.rotation.x = -Math.PI * 0.35;
        tailMesh.position.set(0, 0.22, -0.32);
      } else {
        tailMesh.position.z = -bodyLen * 0.22;
      }
      tailPivot.add(tailMesh);
      spinePivot.add(tailPivot);

      const uGeo = sharedWildlifeAssetCache.getCylinder(0.016, 0.012, legH * 0.55, 6);
      const lGeo = sharedWildlifeAssetCache.getCylinder(0.012, 0.01, legH * 0.48, 6);
      const fGeo = sharedWildlifeAssetCache.getBox(0.04, 0.014, 0.055);
      for (const sign of [1, -1]) {
        legs.push(createJointedLimb(spinePivot, uGeo, lGeo, fGeo, matAccent, matAccent, sign * bodyR * 0.45, legH, 0.02, legH * 0.52, legH * 0.48, lowerLegs));
      }
      break;
    }

    case 'chelonian': {
      const isSea = spec.id === 'sea_turtle';
      const isLandTortoise = spec.id === 'tortoise';
      const shellH = isLandTortoise ? 0.28 : 0.16;
      const shell = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(0.34, 12, 8), matPrimary);
      shell.scale.set(0.95, shellH / 0.34, 1.24);
      shell.position.set(0, isSea ? 0.02 : 0.22, 0);
      spinePivot.add(shell);

      const plastron = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(0.3, 10, 6), matSecondary);
      plastron.scale.set(0.9, 0.22, 1.15);
      plastron.position.set(0, isSea ? -0.05 : 0.12, 0);
      spinePivot.add(plastron);

      headPivot = new THREE.Group();
      headPivot.name = 'Head';
      headPivot.position.set(0, isSea ? 0.03 : 0.2, 0.44);
      const hMesh = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(0.095, 8, 6), matSecondary);
      hMesh.scale.set(0.85, 0.78, 1.25);
      headPivot.add(hMesh);
      attachRealisticEyes(headPivot, matEyeSclera, matIris, 0.02, 0.058, 0.025, 0.06);
      spinePivot.add(headPivot);

      tailPivot = new THREE.Group();
      tailPivot.position.set(0, isSea ? 0 : 0.14, -0.4);
      const tMesh = new THREE.Mesh(sharedWildlifeAssetCache.getCone(0.025, 0.12, 5), matAccent);
      tMesh.rotation.x = -Math.PI * 0.5;
      tailPivot.add(tMesh);
      spinePivot.add(tailPivot);

      const limbGeo = isSea
        ? sharedWildlifeAssetCache.getBox(0.28, 0.035, 0.12)
        : sharedWildlifeAssetCache.getCylinder(0.055, 0.06, 0.16, 7);
      for (const [lx, lz, flip] of [
        [0.24, 0.24, true],
        [-0.24, 0.24, true],
        [0.22, -0.22, false],
        [-0.22, -0.22, false],
      ] as const) {
        const limbP = new THREE.Group();
        limbP.position.set(lx, isSea ? 0.0 : 0.12, lz);
        const lm = new THREE.Mesh(limbGeo, matAccent);
        if (isSea) {
          lm.position.x = (lx > 0 ? 1 : -1) * (flip ? 0.14 : 0.08);
          flippers.push(limbP);
        } else {
          lm.position.y = -0.06;
          legs.push(limbP);
        }
        limbP.add(lm);
        spinePivot.add(limbP);
      }
      break;
    }

    case 'lizard_frog': {
      const isFrog = spec.id === 'frog';
      const torso = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(isFrog ? 0.13 : 0.1, 9, 7), matPrimary);
      torso.scale.set(isFrog ? 1.1 : 0.78, 0.75, isFrog ? 1.25 : 2.1);
      torso.position.set(0, isFrog ? 0.12 : 0.11, 0);
      spinePivot.add(torso);

      headPivot = new THREE.Group();
      headPivot.name = 'Head';
      headPivot.position.set(0, isFrog ? 0.18 : 0.13, isFrog ? 0.14 : 0.24);
      const head = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(isFrog ? 0.095 : 0.072, 8, 6), matSecondary);
      head.scale.set(1.1, 0.72, 1.15);
      headPivot.add(head);
      attachRealisticEyes(headPivot, matEyeSclera, matIris, 0.025, 0.058, 0.045, 0.03);
      spinePivot.add(headPivot);

      if (!isFrog) {
        tailPivot = new THREE.Group();
        tailPivot.position.set(0, 0.1, -0.2);
        const tailM = new THREE.Mesh(sharedWildlifeAssetCache.getCone(0.042, 0.36, 6), matAccent);
        tailM.rotation.x = -Math.PI * 0.5;
        tailM.position.z = -0.18;
        tailPivot.add(tailM);
        spinePivot.add(tailPivot);
      }

      const lGeo = sharedWildlifeAssetCache.getCylinder(0.024, 0.018, 0.12, 6);
      for (const [lx, lz] of [
        [0.11, 0.12],
        [-0.11, 0.12],
        [0.13, -0.12],
        [-0.13, -0.12],
      ]) {
        const lp = new THREE.Group();
        lp.position.set(lx, 0.09, lz);
        const lm = new THREE.Mesh(lGeo, matAccent);
        lm.position.y = -0.04;
        lp.add(lm);
        legs.push(lp);
        spinePivot.add(lp);
      }
      break;
    }

    case 'snake': {
      // Multi-segment sinuous articulated snake chain (Head + 6 spine segments)
      headPivot = new THREE.Group();
      headPivot.name = 'Head';
      headPivot.position.set(0, 0.06, 0.42);
      const sHead = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(0.065, 8, 6), matPrimary);
      sHead.scale.set(1.05, 0.65, 1.35);
      headPivot.add(sHead);
      attachRealisticEyes(headPivot, matEyeSclera, matIris, 0.014, 0.042, 0.018, 0.035);
      spinePivot.add(headPivot);

      let parentSeg: THREE.Object3D = spinePivot;
      for (let s = 0; s < 6; s++) {
        const seg = new THREE.Group();
        seg.name = `SnakeSeg_${s}`;
        seg.position.set(0, s === 0 ? 0.05 : 0, s === 0 ? 0.34 : -0.18);
        const r = Math.max(0.014, 0.052 - s * 0.006);
        const segMesh = new THREE.Mesh(
          sharedWildlifeAssetCache.getCapsule(r, 0.16, 4, 7),
          s % 2 === 0 ? matPrimary : matSecondary
        );
        segMesh.rotation.x = Math.PI * 0.5;
        segMesh.position.z = -0.08;
        seg.add(segMesh);
        parentSeg.add(seg);
        spineSegments.push(seg);
        parentSeg = seg;
      }
      break;
    }

    case 'cetacean': {
      const isWhale = spec.id === 'whale';
      const len = isWhale ? 2.4 : 1.35;
      const rad = isWhale ? 0.46 : 0.22;

      const body = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(rad, 14, 10), matPrimary);
      body.scale.set(0.88, 0.9, len / (rad * 2));
      spinePivot.add(body);

      const belly = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(rad * 0.85, 10, 8), matSecondary);
      belly.scale.set(0.8, 0.65, (len * 0.85) / (rad * 2));
      belly.position.y = -rad * 0.28;
      spinePivot.add(belly);

      headPivot = new THREE.Group();
      headPivot.name = 'Head';
      headPivot.position.set(0, 0, len * 0.42);
      const rostrum = new THREE.Mesh(
        sharedWildlifeAssetCache.getCone(isWhale ? rad * 0.55 : rad * 0.32, isWhale ? 0.55 : 0.35, 8),
        matPrimary
      );
      rostrum.rotation.x = Math.PI * 0.5;
      rostrum.position.z = isWhale ? 0.2 : 0.16;
      headPivot.add(rostrum);
      attachRealisticEyes(headPivot, matEyeSclera, matIris, rad * 0.08, rad * 0.45, 0.02, 0.02);
      spinePivot.add(headPivot);

      if (!isWhale) {
        const dorsal = new THREE.Mesh(sharedWildlifeAssetCache.getCone(0.08, 0.26, 5), matAccent);
        dorsal.position.set(0, rad * 0.95, -0.05);
        dorsal.rotation.x = -0.35;
        spinePivot.add(dorsal);
      }

      for (const sign of [1, -1]) {
        const fP = new THREE.Group();
        fP.position.set(sign * rad * 0.85, -rad * 0.15, len * 0.15);
        const fM = new THREE.Mesh(sharedWildlifeAssetCache.getBox(rad * 1.1, 0.04, rad * 0.55), matAccent);
        fM.position.x = sign * rad * 0.48;
        fM.rotation.y = -sign * 0.35;
        fP.add(fM);
        flippers.push(fP);
        spinePivot.add(fP);
      }

      tailPivot = new THREE.Group();
      tailPivot.name = 'TailBase';
      tailPivot.position.set(0, 0, -len * 0.46);
      const peduncle = new THREE.Mesh(sharedWildlifeAssetCache.getCylinder(rad * 0.42, rad * 0.18, len * 0.32, 8), matPrimary);
      peduncle.rotation.x = Math.PI * 0.5;
      peduncle.position.z = -len * 0.15;
      const fluke = new THREE.Mesh(sharedWildlifeAssetCache.getBox(rad * 1.8, 0.04, rad * 0.72), matAccent);
      fluke.position.z = -len * 0.32;
      tailPivot.add(peduncle, fluke);
      spinePivot.add(tailPivot);
      break;
    }

    case 'pinniped': {
      const torso = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(0.24, 10, 8), matPrimary);
      torso.scale.set(0.88, 0.76, 2.0);
      torso.position.y = 0.18;
      spinePivot.add(torso);

      neckPivot = new THREE.Group();
      neckPivot.position.set(0, 0.25, 0.42);
      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.1, 0.08);
      const hMesh = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(0.14, 9, 7), matSecondary);
      headPivot.add(hMesh);
      attachRealisticEyes(headPivot, matEyeSclera, matIris, 0.028, 0.08, 0.04, 0.09);
      neckPivot.add(headPivot);
      spinePivot.add(neckPivot);

      for (const sign of [1, -1]) {
        const fp = new THREE.Group();
        fp.position.set(sign * 0.2, 0.12, 0.24);
        const fm = new THREE.Mesh(sharedWildlifeAssetCache.getBox(0.24, 0.03, 0.12), matAccent);
        fm.position.x = sign * 0.12;
        fp.add(fm);
        flippers.push(fp);
        spinePivot.add(fp);
      }

      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.14, -0.45);
      const tailFluke = new THREE.Mesh(sharedWildlifeAssetCache.getBox(0.22, 0.04, 0.22), matAccent);
      tailFluke.position.z = -0.11;
      tailPivot.add(tailFluke);
      spinePivot.add(tailPivot);
      break;
    }

    case 'crab': {
      const carapace = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(0.2, 10, 7), matPrimary);
      carapace.scale.set(1.35, 0.55, 0.95);
      carapace.position.y = 0.12;
      spinePivot.add(carapace);

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.18, 0.16);
      attachRealisticEyes(headPivot, matEyeSclera, matIris, 0.022, 0.09, 0.04, 0.02);
      spinePivot.add(headPivot);

      for (const sign of [1, -1]) {
        // Front pincers
        const claw = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(0.065, 6, 5), matSecondary);
        claw.scale.set(0.8, 0.7, 1.6);
        claw.position.set(sign * 0.24, 0.14, 0.22);
        tentacles.push(claw);
        spinePivot.add(claw);

        // 3 walking legs per side
        for (let k = 0; k < 3; k++) {
          const lp = new THREE.Group();
          lp.position.set(sign * 0.24, 0.1, 0.08 - k * 0.09);
          const lm = new THREE.Mesh(sharedWildlifeAssetCache.getCylinder(0.015, 0.01, 0.18, 5), matAccent);
          lm.rotation.z = sign * 0.85;
          lm.position.set(sign * 0.08, -0.04, 0);
          lp.add(lm);
          legs.push(lp);
          spinePivot.add(lp);
        }
      }
      break;
    }

    case 'octopus': {
      const mantle = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(0.2, 10, 8), matPrimary);
      mantle.scale.set(0.86, 1.28, 0.92);
      mantle.position.set(0, 0.16, 0);
      spinePivot.add(mantle);

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.04, 0.12);
      attachRealisticEyes(headPivot, matEyeSclera, matIris, 0.032, 0.11, 0.02, 0.04);
      spinePivot.add(headPivot);

      const armGeo = sharedWildlifeAssetCache.getCylinder(0.036, 0.012, 0.42, 6);
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2;
        const armP = new THREE.Group();
        armP.position.set(Math.cos(ang) * 0.12, -0.04, Math.sin(ang) * 0.12);
        const armM = new THREE.Mesh(armGeo, matSecondary);
        armM.position.set(Math.cos(ang) * 0.16, -0.08, Math.sin(ang) * 0.16);
        armM.rotation.z = -Math.cos(ang) * 0.9;
        armM.rotation.x = Math.sin(ang) * 0.9;
        armP.add(armM);
        tentacles.push(armP);
        spinePivot.add(armP);
      }
      break;
    }

    case 'starfish': {
      const disc = new THREE.Mesh(sharedWildlifeAssetCache.getCylinder(0.11, 0.13, 0.06, 8), matPrimary);
      disc.position.y = 0.035;
      spinePivot.add(disc);
      const armGeo = sharedWildlifeAssetCache.getCone(0.065, 0.34, 6);
      for (let a = 0; a < 5; a++) {
        const ang = (a / 5) * Math.PI * 2;
        const arm = new THREE.Mesh(armGeo, a % 2 === 0 ? matPrimary : matSecondary);
        arm.position.set(Math.cos(ang) * 0.18, 0.03, Math.sin(ang) * 0.18);
        arm.rotation.z = -Math.PI * 0.5;
        arm.rotation.y = -ang;
        tentacles.push(arm);
        spinePivot.add(arm);
      }
      break;
    }

    case 'fish_pelagic':
    default: {
      const isTuna = spec.id === 'tuna';
      const fBody = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(isTuna ? 0.18 : 0.14, 10, 8), matPrimary);
      fBody.scale.set(0.62, 0.92, isTuna ? 2.3 : 1.85);
      spinePivot.add(fBody);

      const dorsal = new THREE.Mesh(sharedWildlifeAssetCache.getCone(0.04, 0.16, 4), matSecondary);
      dorsal.position.set(0, 0.15, -0.02);
      dorsal.rotation.x = -0.35;
      spinePivot.add(dorsal);

      for (const sign of [1, -1]) {
        const pFin = new THREE.Mesh(sharedWildlifeAssetCache.getBox(0.12, 0.015, 0.07), matAccent);
        pFin.position.set(sign * 0.1, -0.03, 0.08);
        pFin.rotation.y = -sign * 0.45;
        flippers.push(pFin);
        spinePivot.add(pFin);
      }

      tailPivot = new THREE.Group();
      tailPivot.name = 'TailBase';
      tailPivot.position.set(0, 0, isTuna ? -0.38 : -0.25);
      const tailFin = new THREE.Mesh(sharedWildlifeAssetCache.getBox(0.025, isTuna ? 0.28 : 0.2, 0.16), matAccent);
      tailFin.position.z = -0.08;
      tailPivot.add(tailFin);
      spinePivot.add(tailPivot);

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.02, isTuna ? 0.22 : 0.16);
      attachRealisticEyes(headPivot, matEyeSclera, matIris, 0.022, 0.068, 0.02, 0.02);
      spinePivot.add(headPivot);
      break;
    }
  }

  let partCount = 0;
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      partCount++;
    }
  });

  root.scale.setScalar(spec.baseScale * scaleFactor);
  return {
    root,
    speciesId: spec.id,
    locomotion: spec.locomotion,
    rigArchetype: spec.rigArchetype,
    bodyGroup,
    spinePivot,
    neckPivot,
    headPivot,
    jawPivot,
    earPivots,
    legs,
    lowerLegs,
    tailPivot,
    tailTipPivot,
    trunkPivot,
    trunkTipPivot,
    leftWing,
    rightWing,
    leftWingTip,
    rightWingTip,
    spineSegments,
    flippers,
    tentacles,
    partCount,
    animBlend: {
      activeBehavior: 0,
      previousBehavior: 0,
      transitionAlpha: 1,
      smoothedBodyY: 0,
      smoothedPitch: 0,
      smoothedRoll: 0,
      smoothedNeckX: 0,
      smoothedHeadX: 0,
      smoothedHeadY: 0,
      smoothedWingFlap: 0,
      smoothedTailYaw: 0,
    },
  };
}

/**
 * Lightweight multi-part Tier-2 LOD silhouette (45m..160m distance) sharing static geometry/material.
 */
export function buildTier2AnimalLodGroup(spec: AnimalSpeciesDefinition): {
  group: THREE.Group;
  mat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const mat = sharedWildlifeAssetCache.getMaterial(spec.primaryHex, 0.84, 0.04);
  const matAcc = sharedWildlifeAssetCache.getMaterial(spec.secondaryHex, 0.84, 0.04);

  const torso = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(0.28, 7, 5), mat);
  torso.scale.set(0.85, 0.82, 1.55);
  torso.position.y =
    spec.locomotion === 'avian' ? 0.2 : spec.locomotion === 'aquatic' ? 0 : 0.45;
  group.add(torso);

  const head = new THREE.Mesh(sharedWildlifeAssetCache.getSphere(0.14, 6, 4), matAcc);
  head.position.set(0, torso.position.y + 0.22, 0.42);
  group.add(head);

  group.scale.setScalar(spec.baseScale);
  return { group, mat };
}

/**
 * Inspects any built AnimalRigHandles for GLTF/GLB hierarchy and vertex triangle budget compatibility.
 */
export function exportAnimalRigGltfMetadata(rig: AnimalRigHandles): AnimalGltfMetadataSummary {
  const bonePivots: string[] = [];
  let meshCount = 0;
  let triangleEstimate = 0;

  rig.root.traverse((obj) => {
    if (obj.name && (obj as THREE.Group).isGroup) {
      bonePivots.push(obj.name);
    }
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      meshCount++;
      const idx = mesh.geometry.getIndex();
      if (idx) {
        triangleEstimate += Math.floor(idx.count / 3);
      } else {
        const pos = mesh.geometry.getAttribute('position');
        if (pos) triangleEstimate += Math.floor(pos.count / 3);
      }
    }
  });

  return {
    nodeName: rig.root.name,
    speciesId: rig.speciesId,
    archetype: rig.rigArchetype,
    bonePivots,
    meshCount,
    triangleEstimate,
  };
}

function isDogOrGoat(id: AnimalSpeciesId): boolean {
  return id === 'dog' || id === 'goat';
}
