import * as THREE from 'three';

/** Outside GTAO sampling radius in world metres (screenSpaceRadius = false). */
export const GTAO_OUTSIDE_RADIUS_M = 2.0;
/** Inside GTAO sampling radius in world metres (screenSpaceRadius = false). */
export const GTAO_INSIDE_RADIUS_M = 0.5;
/** Outside thickness in metres — matches overhang depth while rejecting sky/far towers to prevent halos. */
export const GTAO_OUTSIDE_THICKNESS_M = 2.0;
/** Inside thickness in metres — crisp corners in tighter interior rooms. */
export const GTAO_INSIDE_THICKNESS_M = 0.9;

export const GTAO_SAMPLES = 16;
export const GTAO_DISTANCE_EXPONENT = 1.15;
export const GTAO_DISTANCE_FALLOFF = 1.0;
export const GTAO_SCALE = 2.4;

export const GTAO_PD_RINGS = 2;
export const GTAO_PD_SAMPLES = 16;
export const GTAO_PD_RADIUS = 5.0;
export const GTAO_PD_LUMA_PHI = 10.0;
export const GTAO_PD_DEPTH_PHI = 1.0;
export const GTAO_PD_NORMAL_PHI = 4.0;

/** Full-strength AO darkening on indirect/shadowed surfaces (e.g. under balconies). */
export const GTAO_STRENGTH = 0.95;
/** Residual AO factor on brightly sunlit walls so AO primarily darkens indirect light. */
export const GTAO_DIRECT_SUN_ATTENUATION = 0.16;

/** Keyboard shortcut that toggles the black-and-white AO-only debug view. */
export const GTAO_DEBUG_KEY_CODE = 'KeyO';
export const GTAO_DEBUG_KEY_LABEL = 'O';

export type GtaoViewMode = 'on' | 'ao_only' | 'off';

export interface GtaoStats {
  activeOnGpu: boolean;
  enabled: boolean;
  debugOnlyAo: boolean;
  viewMode: GtaoViewMode;
  isIndoors: boolean;
  radiusM: number;
  thicknessM: number;
  samples: number;
  denoiseEnabled: boolean;
  denoiseSamples: number;
  screenSpaceRadius: boolean;
  strength: number;
  directSunAttenuation: number;
  excludedObjectCount: number;
  toggleKey: string;
}

export interface GtaoExclusionCandidate {
  name?: string;
  parentName?: string;
  isPoints?: boolean;
  isLine?: boolean;
  isLine2?: boolean;
  isSprite?: boolean;
  materialName?: string;
  transparent?: boolean;
  opacity?: number;
  alphaTest?: number;
  transmission?: number;
  depthWrite?: boolean;
  isUnifiedLagoonWaterShader?: boolean;
  excludeFromGtao?: boolean;
}

const EXCLUDED_KEYWORDS = [
  'glass',
  'windshield',
  'skylight',
  'glazing',
  'rain',
  'spray',
  'droplet',
  'splash',
  'particle',
  'spark',
  'smoke',
  'steam',
  'mist',
  'fog',
  'sky',
  'cloud',
  'star',
  'halo',
  'glow',
  'pool_glow',
  'lamp_pool',
  'light_cone',
  'beam',
  'lens',
  'flare',
  'corona',
  'decal',
  'shadow_catcher',
  'puddle',
  'ripple',
  'foam',
  'wake',
  'confetti',
  'dust',
  'firefly',
  'ember',
];

const WATER_KEYWORDS = ['water', 'ocean', 'lagoon', 'unified_lagoon_water', 'sea_surface', 'river_surface'];

const SOLID_WATERFRONT_KEYWORDS = [
  'bridge',
  'deck',
  'pier',
  'bank',
  'embankment',
  'sidewalk',
  'boardwalk',
  'seawall',
  'promenade',
  'parapet',
  'railing',
  'pillar',
  'arch',
  'column',
  'stone',
  'wall',
  'curb',
  'dock',
  'plaza',
  'balcony',
  'terrain',
  'road',
  'building',
  'tower',
  'facade',
];

const WINDOW_GLASS_KEYWORDS = ['window_glass', 'windowpane', 'window_pane', 'storefront_glass'];

export function resolveGtaoRadiusMeters(isIndoors: boolean): number {
  return isIndoors ? GTAO_INSIDE_RADIUS_M : GTAO_OUTSIDE_RADIUS_M;
}

export function resolveGtaoThicknessMeters(isIndoors: boolean): number {
  return isIndoors ? GTAO_INSIDE_THICKNESS_M : GTAO_OUTSIDE_THICKNESS_M;
}

export function resolveGtaoViewMode(enabled: boolean, debugOnlyAo: boolean): GtaoViewMode {
  if (debugOnlyAo) return 'ao_only';
  return enabled ? 'on' : 'off';
}

function containsAny(haystack: string, needles: string[]): boolean {
  for (let i = 0; i < needles.length; i++) {
    if (haystack.includes(needles[i])) return true;
  }
  return false;
}

/**
 * Returns true when an object should be hidden during GTAO's normal+depth G-buffer pass
 * so glass, water, particles, sky domes, and non-cutout transparent effects never cast fake AO.
 * Solid waterfront structures (bridges, banks, piers, stone walls, balconies) remain included.
 */
export function shouldExcludeObjectFromGtao(candidate: GtaoExclusionCandidate): boolean {
  if (candidate.excludeFromGtao) return true;
  if (candidate.isPoints || candidate.isLine || candidate.isLine2 || candidate.isSprite) {
    return true;
  }
  if (candidate.isUnifiedLagoonWaterShader) return true;

  if (typeof candidate.transmission === 'number' && candidate.transmission > 0.08) {
    return true;
  }

  const alphaTest = typeof candidate.alphaTest === 'number' ? candidate.alphaTest : 0;
  const opacity = typeof candidate.opacity === 'number' ? candidate.opacity : 1;

  // Transparent non-cutout materials (glass, particles, decals, mist, water planes)
  if (candidate.transparent && alphaTest <= 0.01 && (opacity < 0.88 || candidate.depthWrite === false)) {
    return true;
  }

  const combined = `${candidate.name ?? ''} ${candidate.parentName ?? ''} ${candidate.materialName ?? ''}`
    .toLowerCase();
  if (!combined.trim()) return false;

  if (containsAny(combined, WINDOW_GLASS_KEYWORDS)) return true;
  if (containsAny(combined, EXCLUDED_KEYWORDS)) return true;

  if (containsAny(combined, WATER_KEYWORDS)) {
    const isSolidWaterfront = containsAny(combined, SOLID_WATERFRONT_KEYWORDS);
    if (!isSolidWaterfront) return true;
  }

  return false;
}

/**
 * Inspects a Three.js Object3D without allocating per-object arrays or strings when possible
 * to decide whether it should be excluded from GTAO's G-buffer pass.
 */
export function shouldExcludeThreeObjectFromGtao(object: THREE.Object3D): boolean {
  const anyObj = object as unknown as {
    isPoints?: boolean;
    isLine?: boolean;
    isLine2?: boolean;
    isSprite?: boolean;
    isMesh?: boolean;
    material?: THREE.Material | THREE.Material[];
    userData?: Record<string, unknown>;
  };

  if (anyObj.userData?.excludeFromGtao === true) return true;
  if (anyObj.isPoints || anyObj.isLine || anyObj.isLine2 || anyObj.isSprite) return true;
  if (!anyObj.isMesh) return false;

  const mat = Array.isArray(anyObj.material) ? anyObj.material[0] : anyObj.material;
  const phys = mat as (THREE.MeshPhysicalMaterial & { transmission?: number }) | undefined;
  const matUserData = (mat as { userData?: Record<string, unknown> } | undefined)?.userData;

  return shouldExcludeObjectFromGtao({
    name: object.name,
    parentName: object.parent?.name,
    materialName: mat?.name,
    transparent: mat?.transparent,
    opacity: mat?.opacity,
    alphaTest: mat?.alphaTest,
    depthWrite: mat?.depthWrite,
    transmission: typeof phys?.transmission === 'number' ? phys.transmission : undefined,
    isUnifiedLagoonWaterShader: matUserData?.isUnifiedLagoonWaterShader === true,
    excludeFromGtao: matUserData?.excludeFromGtao === true,
  });
}

/**
 * Indirect-light-weighted GTAO composite shader.
 * - Darkens primarily indirect/shadowed areas (deep lines under balconies & recessed corners).
 * - Keeps walls in full sun subtle via luminance attenuation.
 * - Guards sky depth (>= 0.9999) so distant silhouettes and towers never acquire a grey halo.
 * - When uDebugOnlyAo > 0.5, outputs the pure black-and-white denoised AO buffer.
 */
export const GtaoCompositeShader = {
  name: 'GtaoCompositeShader',
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    tGtao: { value: null as THREE.Texture | null },
    tDepth: { value: null as THREE.DepthTexture | null },
    uAoEnabled: { value: 1.0 },
    uDebugOnlyAo: { value: 0.0 },
    uAoStrength: { value: GTAO_STRENGTH },
    uDirectSunAttenuation: { value: GTAO_DIRECT_SUN_ATTENUATION },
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
    uniform sampler2D tGtao;
    uniform sampler2D tDepth;
    uniform float uAoEnabled;
    uniform float uDebugOnlyAo;
    uniform float uAoStrength;
    uniform float uDirectSunAttenuation;
    varying vec2 vUv;

    void main() {
      float depth = texture2D(tDepth, vUv).r;
      float rawAo = texture2D(tGtao, vUv).r;

      // Sky pixels (far plane) stay strictly unoccluded white to prevent tower halos
      float ao = (depth >= 0.99985) ? 1.0 : clamp(rawAo, 0.0, 1.0);

      // Black-and-white AO-only inspection mode (toggled by key O)
      if (uDebugOnlyAo > 0.5) {
        gl_FragColor = vec4(vec3(ao), 1.0);
        return;
      }

      vec4 base = texture2D(tDiffuse, vUv);
      if (uAoEnabled < 0.5 || depth >= 0.99985) {
        gl_FragColor = base;
        return;
      }

      vec3 col = max(base.rgb, vec3(0.0));
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));

      // Indirect light mask: full strength in shadows/under balconies, subtle on sunlit walls
      float indirectMask = mix(1.0, uDirectSunAttenuation, smoothstep(0.18, 0.75, luma));
      float aoFactor = mix(1.0, ao, clamp(uAoStrength * indirectMask, 0.0, 1.0));

      gl_FragColor = vec4(col * aoFactor, base.a);
    }
  `,
};
