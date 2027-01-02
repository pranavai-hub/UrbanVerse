import * as THREE from 'three';

/**
 * MIT-Licensed Microsoft Rocketbox Real Human Assets, Clip Decoder & Three.js 0.187 Shader Helper
 *
 * External Asset Credit & Licence:
 *   Microsoft Rocketbox Avatar Library
 *   Copyright (c) 2020 Microsoft Corporation. MIT License.
 *   Full license text: public/assets/models/people/LICENSE-Microsoft-Rocketbox.txt
 *   Source: https://github.com/microsoft/Microsoft-Rocketbox
 */

export const ROCKETBOX_MANIFEST_URL = '/assets/models/people/rocketbox_manifest.json';
export const ROCKETBOX_CLIPS_BIN_URL = '/assets/models/people/rocketbox_clips.bin';

export const HERO_MALE_MODEL = 'business_male_01.glb';
export const HERO_FEMALE_MODEL = 'female_adult_01.glb';

export const TARGET_HEAD_HEIGHT_FEMALE_M = 1.5;
export const TARGET_HEAD_HEIGHT_MALE_M = 1.6;
export const ROCKETBOX_SHOE_SOLE_OFFSET_M = 0.02;

export type RocketboxExtendedAction =
  | 'stand'
  | 'look_around'
  | 'stroll'
  | 'walk'
  | 'fast_walk'
  | 'cool_walk'
  | 'run'
  | 'sprint'
  | 'wave'
  | 'cheer'
  | 'clap'
  | 'sit'
  | 'jump';

export interface RocketboxModelEntry {
  id: string;
  name: string;
  filename: string;
  isFemale: boolean;
  bytes: number;
  textures: Record<string, string>;
}

export interface RocketboxClipTrackEntry {
  bone: string;
  byteOffset: number;
  byteLength: number;
  sampleCount: number;
}

export interface RocketboxClipEntry {
  duration: number;
  tracks: RocketboxClipTrackEntry[];
}

export interface RocketboxManifest {
  version: number;
  license: string;
  clipsFile: string;
  clipsTotalBytes: number;
  models: RocketboxModelEntry[];
  clips: Record<string, RocketboxClipEntry>;
}

export interface RocketboxMaterialOptions {
  isHero?: boolean;
  hueShiftRad?: number;
  brightness?: number;
  hairColorHex?: number | null;
}

export const ROCKETBOX_CLIP_SUFFIX: Record<Exclude<RocketboxExtendedAction, 'sit' | 'jump'>, string> = {
  stand: 'Stand',
  look_around: 'Look around',
  stroll: 'Stroll',
  walk: 'Walk',
  fast_walk: 'Fast walk',
  cool_walk: 'Cool walk',
  run: 'Run',
  sprint: 'Sprint',
  wave: 'Wave',
  cheer: 'Cheer',
  clap: 'Clap',
};

export const ROCKETBOX_CROWD_HAIR_PALETTE = [
  0x261d18, // natural espresso black (non-crushed)
  0x4a2f22, // dark brown
  0x7a4e30, // warm chestnut brown
  0xc9a876, // dark blonde
  0xa64b27, // auburn red
  0x9a9ea3, // silver grey
] as const;

export const ROCKETBOX_MODEL_CATALOG = {
  heroes: {
    phoenix: HERO_MALE_MODEL,
    celeste: HERO_FEMALE_MODEL,
  },
  maleCasual: ['male_adult_01.glb', 'male_adult_05.glb', 'male_adult_08.glb', 'male_adult_12.glb'],
  femaleCasual: ['female_adult_01.glb', 'female_adult_05.glb', 'female_adult_08.glb', 'female_adult_11.glb', 'female_party_01.glb'],
  maleBusiness: ['business_male_01.glb'],
  femaleBusiness: ['business_female_02.glb'],
  uniforms: {
    construction: 'construction_male_01.glb',
    medical: 'medical_female_01.glb',
    police: 'police_male_01.glb',
    fire: 'fire_male_01.glb',
    chef: 'chef_female_01.glb',
  },
} as const;

/**
 * Selects the most appropriate licensed Rocketbox GLB filename for a crowd NPC based on job, role, and gender.
 */
export function pickCrowdRocketboxModel(
  spec: { isFemale: boolean; job?: string; role?: string },
  index: number
): string {
  const job = (spec.job || '').toLowerCase();
  if (/police|officer|cop|security/.test(job)) return ROCKETBOX_MODEL_CATALOG.uniforms.police;
  if (/fire|paramedic/.test(job)) return ROCKETBOX_MODEL_CATALOG.uniforms.fire;
  if (/doctor|nurse|medic|physio|hospital/.test(job)) return ROCKETBOX_MODEL_CATALOG.uniforms.medical;
  if (/chef|baker|barista|cook/.test(job)) {
    // Note: source bundle omits chef_female_01's f110_A_head texture, so use fully textured female_adult_08.glb
    return spec.isFemale ? 'female_adult_08.glb' : 'male_adult_05.glb';
  }
  if (/construct|builder|worker|engineer|mechanic/.test(job)) {
    return /software/i.test(job)
      ? 'male_adult_08.glb'
      : ROCKETBOX_MODEL_CATALOG.uniforms.construction;
  }
  if (/accountant|architect|lawyer|banker|manager|journalist|business|executive/.test(job)) {
    return spec.isFemale
      ? ROCKETBOX_MODEL_CATALOG.femaleBusiness[0]
      : spec.role === 'walker'
        ? 'male_adult_12.glb'
        : ROCKETBOX_MODEL_CATALOG.maleBusiness[0];
  }
  if (spec.isFemale) {
    const pool = ROCKETBOX_MODEL_CATALOG.femaleCasual;
    return pool[Math.abs(index) % pool.length];
  }
  const pool = ROCKETBOX_MODEL_CATALOG.maleCasual;
  return pool[Math.abs(index) % pool.length];
}

/**
 * Maps internal CharacterAnimState + locomotion telemetry to the richest matching Rocketbox mo-cap clip.
 */
export function resolveExtendedGlbAction(
  animState: string,
  speedMps = 0,
  isGrounded = true,
  isSeated = false,
  greetTimer = 0
): RocketboxExtendedAction {
  if (isSeated || animState === 'sit' || animState === 'driving' || animState === 'sit_car') {
    return 'sit';
  }
  if (!isGrounded || animState === 'jump' || animState === 'fall') {
    return 'jump';
  }
  if (greetTimer > 0.05 || animState === 'greet' || animState === 'wave') {
    return 'wave';
  }
  if (animState === 'cheer') return 'cheer';
  if (animState === 'clap') return 'clap';
  if (animState === 'sprint' || speedMps >= 4.0) return 'sprint';
  if (animState === 'run' || speedMps >= 2.35) return 'run';
  if (animState === 'walk_fast' || speedMps >= 1.65) return 'fast_walk';
  if (animState === 'walk_slow' || (speedMps > 0.15 && speedMps < 1.0)) return 'stroll';
  if (
    animState === 'walk' ||
    animState === 'crouch_walk' ||
    animState === 'carry_walk' ||
    animState === 'strafe_left' ||
    animState === 'strafe_right' ||
    animState === 'walk_back' ||
    speedMps >= 1.0
  ) {
    return 'walk';
  }
  if (animState === 'look_around') return 'look_around';
  return 'stand';
}

/**
 * Decodes Int16 quantized quaternions from rocketbox_clips.bin into normalized Float32Array quaternions.
 */
export function decodeClipTrackQuaternions(rawInt16: Int16Array): Float32Array {
  const out = new Float32Array(rawInt16.length);
  const count = rawInt16.length >> 2;
  for (let i = 0; i < count; i++) {
    const o = i * 4;
    let x = rawInt16[o] / 32767;
    let y = rawInt16[o + 1] / 32767;
    let z = rawInt16[o + 2] / 32767;
    let w = rawInt16[o + 3] / 32767;
    const len = Math.hypot(x, y, z, w);
    if (len > 1e-6) {
      const inv = 1 / len;
      x *= inv;
      y *= inv;
      z *= inv;
      w *= inv;
    } else {
      x = 0;
      y = 0;
      z = 0;
      w = 1;
    }
    out[o] = x;
    out[o + 1] = y;
    out[o + 2] = z;
    out[o + 3] = w;
  }
  return out;
}

/**
 * Builds all 22 THREE.AnimationClips from the manifest and raw ArrayBuffer.
 */
export function buildRocketboxClipsFromBinary(
  manifest: RocketboxManifest,
  clipsBuffer: ArrayBuffer
): Record<string, THREE.AnimationClip> {
  const clips: Record<string, THREE.AnimationClip> = {};
  for (const [clipName, clipDef] of Object.entries(manifest.clips)) {
    const tracks: THREE.KeyframeTrack[] = [];
    const duration = Math.max(0.05, clipDef.duration);
    for (const tr of clipDef.tracks) {
      const int16 = new Int16Array(clipsBuffer, tr.byteOffset, tr.byteLength / 2);
      const quats = decodeClipTrackQuaternions(int16);
      const sampleCount = tr.sampleCount;
      const times = new Float32Array(sampleCount);
      if (sampleCount <= 1) {
        times[0] = 0;
      } else {
        const denom = sampleCount - 1;
        for (let i = 0; i < sampleCount; i++) {
          times[i] = (duration * i) / denom;
        }
      }
      // Three.js GLTFLoader sanitizes spaces in bone names to underscores
      const boneName = tr.bone.replace(/\s+/g, '_');
      tracks.push(new THREE.QuaternionKeyframeTrack(`${boneName}.quaternion`, times, quats));
    }
    clips[clipName] = new THREE.AnimationClip(clipName, duration, tracks);
  }
  return clips;
}

export interface LoadedRocketboxBundle {
  manifest: RocketboxManifest;
  clips: Record<string, THREE.AnimationClip>;
  modelsByFilename: Map<string, RocketboxModelEntry>;
}

let _bundlePromise: Promise<LoadedRocketboxBundle | null> | null = null;
const _textureCache = new Map<string, Promise<THREE.Texture | null>>();

export function loadRocketboxManifestAndClips(): Promise<LoadedRocketboxBundle | null> {
  if (_bundlePromise) return _bundlePromise;
  _bundlePromise = (async (): Promise<LoadedRocketboxBundle | null> => {
    if (typeof window === 'undefined' || typeof fetch === 'undefined') return null;
    try {
      const [mResp, bResp] = await Promise.all([
        fetch(ROCKETBOX_MANIFEST_URL),
        fetch(ROCKETBOX_CLIPS_BIN_URL),
      ]);
      if (!mResp.ok || !bResp.ok) return null;
      const mCt = mResp.headers.get('content-type') || '';
      if (/text\/html/i.test(mCt)) return null;
      const manifest = (await mResp.json()) as RocketboxManifest;
      const clipsBuffer = await bResp.arrayBuffer();
      if (clipsBuffer.byteLength < 1024) return null;
      const clips = buildRocketboxClipsFromBinary(manifest, clipsBuffer);
      const modelsByFilename = new Map<string, RocketboxModelEntry>();
      for (const entry of manifest.models) {
        modelsByFilename.set(entry.filename, entry);
      }
      // Keep person_01.glb aliased cleanly to male_adult_01.glb
      const alias = modelsByFilename.get('male_adult_01.glb');
      if (alias && !modelsByFilename.has('person_01.glb')) {
        modelsByFilename.set('person_01.glb', alias);
      }
      return { manifest, clips, modelsByFilename };
    } catch {
      return null;
    }
  })();
  return _bundlePromise;
}

export function loadRocketboxTextureOnce(
  relativePath: string,
  loader: THREE.TextureLoader
): Promise<THREE.Texture | null> {
  const existing = _textureCache.get(relativePath);
  if (existing) return existing;
  const url = `/assets/models/people/${relativePath}`;
  const promise = new Promise<THREE.Texture | null>((resolve) => {
    loader.load(
      url,
      (tex) => {
        tex.flipY = false;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      () => resolve(null)
    );
  });
  _textureCache.set(relativePath, promise);
  return promise;
}

/**
 * Finds a Rocketbox Bip01 bone tolerating either underscore or space naming.
 */
export function findRocketboxBone(root: THREE.Object3D, suffix: string): THREE.Object3D | null {
  return (
    root.getObjectByName(`Bip01_${suffix}`) ??
    root.getObjectByName(`Bip01 ${suffix.replace(/_/g, ' ')}`) ??
    null
  );
}

const _tmpVecA = new THREE.Vector3();
const _tmpVecB = new THREE.Vector3();

/**
 * Averages (L_Toe0 - L_Foot) and (R_Toe0 - R_Foot) in world space and returns yaw offset so the character faces +Z.
 */
export function computeRocketboxForwardYawFix(root: THREE.Object3D): number {
  root.updateMatrixWorld(true);
  const lToe = findRocketboxBone(root, 'L_Toe0');
  const lFoot = findRocketboxBone(root, 'L_Foot');
  const rToe = findRocketboxBone(root, 'R_Toe0');
  const rFoot = findRocketboxBone(root, 'R_Foot');
  let dx = 0;
  let dz = 0;
  if (lToe && lFoot) {
    lToe.getWorldPosition(_tmpVecA);
    lFoot.getWorldPosition(_tmpVecB);
    dx += _tmpVecA.x - _tmpVecB.x;
    dz += _tmpVecA.z - _tmpVecB.z;
  }
  if (rToe && rFoot) {
    rToe.getWorldPosition(_tmpVecA);
    rFoot.getWorldPosition(_tmpVecB);
    dx += _tmpVecA.x - _tmpVecB.x;
    dz += _tmpVecA.z - _tmpVecB.z;
  }
  if (Math.hypot(dx, dz) < 1e-4) return 0;
  return -Math.atan2(dx, dz);
}

/**
 * Scales the Rocketbox skeleton so toe-to-Head bone matches 1.50 m (women) or 1.60 m (men).
 */
export function computeRocketboxHeightScale(root: THREE.Object3D, isFemale: boolean): number {
  root.updateMatrixWorld(true);
  const head = findRocketboxBone(root, 'Head');
  const toe = findRocketboxBone(root, 'L_Toe0') ?? findRocketboxBone(root, 'L_Foot');
  const target = isFemale ? TARGET_HEAD_HEIGHT_FEMALE_M : TARGET_HEAD_HEIGHT_MALE_M;
  if (head && toe) {
    head.getWorldPosition(_tmpVecA);
    toe.getWorldPosition(_tmpVecB);
    const dist = _tmpVecA.distanceTo(_tmpVecB);
    if (dist > 0.4) return target / dist;
  }
  const box = new THREE.Box3().setFromObject(root);
  const h = box.max.y - box.min.y;
  if (h > 0.4) return (target + 0.14) / h;
  return 1;
}

/**
 * Builds a Three.js 0.187 MeshStandardMaterial for a Rocketbox material slot.
 * - Uses NO legacy `skinning: true` or `sRGBEncoding` flags.
 * - Hero characters keep crisp natural photographic textures untouched.
 * - Crowd characters apply skin-protected clothing hue/brightness shifts & optional hair recolouring.
 * - Opacity hair/eyelash cards use cutout alphaTest (depthWrite=true, DoubleSide) to prevent black cards & sorting artifacts.
 */
export function createRocketboxMaterial(
  texture: THREE.Texture | null,
  matName: string,
  opts: RocketboxMaterialOptions = {}
): THREE.MeshStandardMaterial {
  const lowerName = (matName || '').toLowerCase();
  const isOpacity = lowerName.endsWith('opacity') || lowerName.includes('hair');
  const isHead = lowerName.includes('head');
  const isGlasses = lowerName.includes('glass');
  const isGear =
    lowerName.includes('helmet') ||
    lowerName.includes('equipment') ||
    lowerName.includes('tools') ||
    lowerName.includes('pistol');
  const isBody = lowerName.includes('body');

  const roughness = isGlasses
    ? 0.14
    : isGear
      ? 0.44
      : isHead
        ? 0.62
        : isOpacity
          ? 0.72
          : 0.78;
  const metalness = isGlasses ? 0.3 : isGear ? 0.22 : 0.02;

  const mat = new THREE.MeshStandardMaterial({
    name: matName,
    ...(texture ? { map: texture } : {}),
    color: !texture && isHead ? 0xd4a482 : 0xffffff,
    roughness,
    metalness,
    envMapIntensity: isGlasses ? 1.15 : isGear ? 0.85 : 0.65,
    transparent: false,
    alphaTest: isOpacity ? 0.28 : 0,
    depthWrite: true,
    side: isOpacity ? THREE.DoubleSide : THREE.FrontSide,
  });

  if (isOpacity && texture) {
    mat.alphaToCoverage = true;
  }

  const isHero = Boolean(opts.isHero);
  const hueVal = isHero ? 0 : (opts.hueShiftRad ?? 0);
  const brightVal = isHero ? 1 : (opts.brightness ?? 1);
  const hasHairOverride = !isHero && opts.hairColorHex !== null && opts.hairColorHex !== undefined;
  const needsClothingShift =
    !isHero && isBody && (Math.abs(hueVal) > 0.005 || Math.abs(brightVal - 1) > 0.005);
  const needsHairShift = hasHairOverride && (isHead || isOpacity);

  if (needsClothingShift || needsHairShift) {
    const hueUniform = { value: hueVal };
    const valUniform = { value: brightVal };
    const hairColorUniform = { value: new THREE.Color(opts.hairColorHex ?? 0x2c241e) };

    const variantKey = needsHairShift
      ? isOpacity
        ? 'rb_hair_op_v1'
        : 'rb_head_v1'
      : 'rb_body_hue_v1';

    mat.customProgramCacheKey = () => variantKey;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uRbHue = hueUniform;
      shader.uniforms.uRbVal = valUniform;
      shader.uniforms.uRbHairCol = hairColorUniform;
      shader.fragmentShader =
        'uniform float uRbHue;\nuniform float uRbVal;\nuniform vec3 uRbHairCol;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          {
            vec3 rbC = diffuseColor.rgb;
            float rbL = dot(rbC, vec3(0.2126, 0.7152, 0.0722));
            ${
              needsHairShift
                ? isOpacity
                  ? `diffuseColor.rgb = mix(rbC, uRbHairCol * (rbL * 3.8 + 0.045), 0.78);`
                  : `diffuseColor.rgb = mix(rbC, uRbHairCol * (rbL * 3.8 + 0.045), 1.0 - smoothstep(0.014, 0.065, rbL));`
                : `
                  // Protect natural skin pixels in linear space so faces, necks, hands stay untouched
                  bool rbSkin = rbC.r > rbC.g * 1.15 && rbC.g > rbC.b && (rbC.r - rbC.b) > 0.04;
                  if (!rbSkin) {
                    vec3 rbK = vec3(0.57735);
                    float rbA = cos(uRbHue);
                    diffuseColor.rgb = max(rbC * rbA + cross(rbK, rbC) * sin(uRbHue) + rbK * dot(rbK, rbC) * (1.0 - rbA), 0.0) * uRbVal;
                  }
                `
            }
          }`
        );
    };
  }

  return mat;
}

export function resetRocketboxRealAssetsCacheForTest(): void {
  _bundlePromise = null;
  _textureCache.clear();
}
