import * as THREE from 'three';

/**
 * Physical automotive clearcoat optical constants (polyurethane/acrylic topcoat over metallic base paint).
 */
export const CLEARCOAT_IOR = 1.5;
export const CLEARCOAT_F0 = ((CLEARCOAT_IOR - 1) / (CLEARCOAT_IOR + 1)) ** 2; // 0.04 exact dielectric F0
export const MIRROR_CLEARCOAT_ROUGHNESS = 0.025;
export const CLEARCOAT_ENV_INTENSITY = 1.45;
export const CLEARCOAT_FRESNEL_CACHE_KEY = 'urbanverse_mirror_clearcoat_fresnel_v1';

export interface MirrorClearcoatOptions {
  /** Base clearcoat weight (0..1). Default: 1.0 */
  clearcoat?: number;
  /** Mirror-smooth topcoat roughness (0..1). Default: 0.025 */
  clearcoatRoughness?: number;
  /** Environment reflection multiplier on painted shell. Default: 1.45 */
  envMapIntensity?: number;
  /** Optional strength multiplier for the dedicated grazing Fresnel sky/sun coat sheen. Default: 1.0 */
  fresnelSheenStrength?: number;
}

/**
 * Exact Schlick dielectric Fresnel equation for the independent clearcoat layer over metallic paint.
 * At normal incidence (nDotV = 1), returns F0 = 0.04 (4% reflection). At grazing angles (nDotV -> 0), approaches 1.0.
 */
export function computeClearcoatFresnel(
  nDotV: number,
  ior = CLEARCOAT_IOR,
  coatWeight = 1.0
): number {
  const safeIor = Math.max(1.0, ior);
  const f0 = ((safeIor - 1) / (safeIor + 1)) ** 2;
  const clamped = Math.max(0, Math.min(1, nDotV));
  const fresnel = f0 + (1 - f0) * (1 - clamped) ** 5;
  return Math.max(0, Math.min(1, coatWeight)) * fresnel;
}

/**
 * Builds the GLSL snippet for the dedicated mirror-smooth clearcoat Fresnel layer injected into
 * Three.js MeshPhysicalMaterial after the base paint & built-in clearcoat pass.
 * Uses its own dielectric Schlick Fresnel (F0 = 0.04, F90 = 1.0) independent from the metallic base.
 */
export function buildClearcoatFresnelGlsl(fresnelSheenStrength = 1.0): string {
  const strengthStr = Math.max(0, Math.min(2, fresnelSheenStrength)).toFixed(3);
  return /* glsl */ `
  #ifdef USE_CLEARCOAT
    {
      vec3 ccN = normalize( vCcWorldNormal );
      vec3 ccV = normalize( cameraPosition - vCcWorldPos );
      // Independent dielectric Schlick Fresnel for the polyurethane clearcoat (IOR 1.5 => F0 = 0.04)
      float ccNdotV = clamp( dot( ccN, ccV ), 0.0, 1.0 );
      float ccInv = 1.0 - ccNdotV;
      float ccFresnel = 0.04 + 0.96 * ( ccInv * ccInv * ccInv * ccInv * ccInv );
      float ccSmooth = clamp( 1.0 - material.clearcoatRoughness * 2.2, 0.0, 1.0 );
      float ccWeight = material.clearcoat * ccSmooth * ${strengthStr};

      vec3 ccReflDir = reflect( -ccV, ccN );
      // Crisp sky-to-horizon mirror reflection band (soft blue-grey sky, bright horizon #b4cbe4, warm bounce below)
      float upY = ccReflDir.y;
      vec3 ccSkyZenith = vec3( 0.42, 0.56, 0.78 );
      vec3 ccHorizon = vec3( 0.78, 0.86, 0.96 );
      vec3 ccGround = vec3( 0.20, 0.18, 0.15 );
      float skyMix = smoothstep( -0.05, 0.52, upY );
      float horBand = exp( -abs( upY ) * 9.5 );
      vec3 ccEnvCol = mix( ccGround, ccSkyZenith, skyMix ) + ccHorizon * horBand * 0.55;

      // Sharp mirror sun specular glint aligned with Phase 1 warm sun offset (28, 24, 12)
      vec3 ccSunDir = normalize( vec3( 28.0, 24.0, 12.0 ) );
      float ccSunSpec = pow( max( dot( ccReflDir, ccSunDir ), 0.0 ), mix( 48.0, 420.0, ccSmooth ) );
      vec3 ccSunCol = vec3( 1.0, 0.88, 0.72 ) * ccSunSpec * ( 0.45 + 0.85 * ccFresnel );

      // Energy-preserving dual-layer clearcoat blend: subtle base darkening at grazing angle + mirror coat reflection
      float ccMix = clamp( ccFresnel * ccWeight * 0.78, 0.0, 0.72 );
      outgoingLight = outgoingLight * ( 1.0 - ccMix * 0.42 ) + ( ccEnvCol * ccFresnel * 0.58 + ccSunCol ) * ccWeight;
    }
  #endif
  `;
}

const _patchedMaterials = new WeakSet<THREE.MeshPhysicalMaterial>();

/**
 * Upgrades any Three.js MeshPhysicalMaterial vehicle paint to a mirror-smooth automotive clearcoat
 * with its own independent dielectric Schlick Fresnel reflection layer.
 * Respects dynamic updates to `material.clearcoat` and `material.clearcoatRoughness` (damage, dirt, matte finish).
 */
export function applyMirrorClearcoatFresnel(
  material: THREE.MeshPhysicalMaterial,
  options: MirrorClearcoatOptions = {}
): THREE.MeshPhysicalMaterial {
  const clearcoat = options.clearcoat ?? 1.0;
  const clearcoatRoughness = options.clearcoatRoughness ?? MIRROR_CLEARCOAT_ROUGHNESS;
  const envMapIntensity = options.envMapIntensity ?? CLEARCOAT_ENV_INTENSITY;
  const sheenStrength = options.fresnelSheenStrength ?? 1.0;

  material.ior = CLEARCOAT_IOR;
  material.clearcoat = clearcoat;
  material.clearcoatRoughness = clearcoatRoughness;
  material.envMapIntensity = envMapIntensity;

  if (!_patchedMaterials.has(material)) {
    _patchedMaterials.add(material);
    material.customProgramCacheKey = () => `${CLEARCOAT_FRESNEL_CACHE_KEY}_${sheenStrength.toFixed(2)}`;
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vCcWorldNormal;
varying vec3 vCcWorldPos;`
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
  vec4 ccWp = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    ccWp = instanceMatrix * ccWp;
  #endif
  ccWp = modelMatrix * ccWp;
  vCcWorldPos = ccWp.xyz;
  mat3 ccNm = mat3( modelMatrix );
  #ifdef USE_INSTANCING
    ccNm = ccNm * mat3( instanceMatrix );
  #endif
  vCcWorldNormal = normalize( ccNm * objectNormal );`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vCcWorldNormal;
varying vec3 vCcWorldPos;`
        )
        .replace(
          '#include <opaque_fragment>',
          `${buildClearcoatFresnelGlsl(sheenStrength)}
#include <opaque_fragment>`
        );
    };
    material.needsUpdate = true;
  }

  return material;
}
