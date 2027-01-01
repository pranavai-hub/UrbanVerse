import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  CLEARCOAT_F0,
  CLEARCOAT_IOR,
  MIRROR_CLEARCOAT_ROUGHNESS,
  applyMirrorClearcoatFresnel,
  buildClearcoatFresnelGlsl,
  computeClearcoatFresnel,
} from './clearcoatFresnelPaint';

test('clearcoat dielectric Fresnel uses IOR 1.5 (F0 = 0.04) and increases monotonically toward grazing angle', () => {
  assert.equal(CLEARCOAT_IOR, 1.5);
  assert.ok(Math.abs(CLEARCOAT_F0 - 0.04) < 1e-6, `F0=${CLEARCOAT_F0}`);

  const fNormal = computeClearcoatFresnel(1.0);
  const fMid = computeClearcoatFresnel(0.5);
  const fLow = computeClearcoatFresnel(0.2);
  const fGrazing = computeClearcoatFresnel(0.0);

  assert.ok(Math.abs(fNormal - 0.04) < 1e-6, `normal incidence Fresnel=${fNormal}`);
  assert.ok(Math.abs(fGrazing - 1.0) < 1e-6, `grazing Fresnel=${fGrazing}`);
  assert.ok(fNormal < fMid && fMid < fLow && fLow < fGrazing, 'Fresnel must rise toward grazing angle');
  assert.equal(computeClearcoatFresnel(0.3, 1.5, 0), 0, 'zero clearcoat weight zeroes Fresnel');
});

test('applyMirrorClearcoatFresnel configures mirror-smooth clearcoat & valid Three.js r187 shader anchors', () => {
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xcc2233, metalness: 0.75, roughness: 0.24 });
  applyMirrorClearcoatFresnel(mat);

  assert.equal(mat.clearcoat, 1.0);
  assert.equal(mat.clearcoatRoughness, MIRROR_CLEARCOAT_ROUGHNESS);
  assert.ok(mat.clearcoatRoughness <= 0.04, 'clearcoat must be mirror-smooth');
  assert.equal(mat.ior, 1.5);
  assert.ok(Math.abs(mat.reflectivity - 0.5) < 1e-6, `reflectivity=${mat.reflectivity}`);
  assert.ok(mat.envMapIntensity >= 1.2, 'clearcoat env reflections should be crisp');

  const glsl = buildClearcoatFresnelGlsl(1.0);
  assert.ok(glsl.includes('0.04 + 0.96'), 'GLSL should include independent dielectric Schlick Fresnel');
  assert.ok(glsl.includes('vCcWorldNormal'));
  assert.ok(glsl.includes('reflect( -ccV, ccN )'));

  // Verify exact anchors exist inside Three.js r187 ShaderLib.physical
  assert.ok(THREE.ShaderLib.physical.vertexShader.includes('#include <common>'));
  assert.ok(THREE.ShaderLib.physical.vertexShader.includes('#include <worldpos_vertex>'));
  assert.ok(THREE.ShaderLib.physical.fragmentShader.includes('#include <common>'));
  assert.ok(THREE.ShaderLib.physical.fragmentShader.includes('#include <opaque_fragment>'));
});
