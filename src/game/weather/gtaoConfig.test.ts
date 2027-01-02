import assert from 'node:assert/strict';
import test from 'node:test';
import {
  GTAO_DEBUG_KEY_CODE,
  GTAO_DIRECT_SUN_ATTENUATION,
  GTAO_INSIDE_RADIUS_M,
  GTAO_OUTSIDE_RADIUS_M,
  GTAO_PD_DEPTH_PHI,
  GTAO_PD_SAMPLES,
  GTAO_SAMPLES,
  GTAO_STRENGTH,
  GtaoCompositeShader,
  resolveGtaoRadiusMeters,
  resolveGtaoThicknessMeters,
  resolveGtaoViewMode,
  shouldExcludeObjectFromGtao,
} from './gtaoConfig';

test('GTAO world-metre radii, samples, and denoise config match spec', () => {
  assert.equal(GTAO_OUTSIDE_RADIUS_M, 2.0);
  assert.equal(GTAO_INSIDE_RADIUS_M, 0.5);
  assert.equal(resolveGtaoRadiusMeters(false), 2.0);
  assert.equal(resolveGtaoRadiusMeters(true), 0.5);
  assert.equal(GTAO_SAMPLES, 16);
  assert.equal(GTAO_PD_SAMPLES, 16);
  assert.ok(resolveGtaoThicknessMeters(false) <= 2.2);
  assert.ok(resolveGtaoThicknessMeters(true) < resolveGtaoThicknessMeters(false));
  assert.ok(GTAO_PD_DEPTH_PHI > 0 && GTAO_PD_DEPTH_PHI <= 1.5);
  assert.equal(GTAO_DEBUG_KEY_CODE, 'KeyO');
});

test('GTAO excludes glass, water, particles, clouds, glow, and non-cutout transparent meshes', () => {
  assert.equal(shouldExcludeObjectFromGtao({ isPoints: true, name: 'rain_points' }), true);
  assert.equal(shouldExcludeObjectFromGtao({ isLine: true, name: 'rain_streaks' }), true);
  assert.equal(shouldExcludeObjectFromGtao({ isSprite: true, name: 'lamp_sprite' }), true);
  assert.equal(shouldExcludeObjectFromGtao({ name: 'lagoon_water', isUnifiedLagoonWaterShader: true }), true);
  assert.equal(shouldExcludeObjectFromGtao({ name: 'ocean_plane', materialName: 'OceanWaterMat' }), true);
  assert.equal(shouldExcludeObjectFromGtao({ name: 'tower_window_glass', materialName: 'GlassMat' }), true);
  assert.equal(shouldExcludeObjectFromGtao({ name: 'car_windshield', transmission: 0.92 }), true);
  assert.equal(shouldExcludeObjectFromGtao({ name: 'splash_droplet', transparent: true, opacity: 0.45 }), true);
  assert.equal(shouldExcludeObjectFromGtao({ name: 'cloud_layer', transparent: true, depthWrite: false }), true);
  assert.equal(shouldExcludeObjectFromGtao({ name: 'street_lamp_glow' }), true);
  assert.equal(shouldExcludeObjectFromGtao({ name: 'custom_prop', excludeFromGtao: true }), true);
});

test('GTAO keeps solid architecture, balconies, bridges, waterfront walls, and cutout foliage included', () => {
  assert.equal(shouldExcludeObjectFromGtao({ name: 'downtown_tower_A', materialName: 'plaster' }), false);
  assert.equal(shouldExcludeObjectFromGtao({ name: 'balcony_slab_03', materialName: 'concrete' }), false);
  assert.equal(shouldExcludeObjectFromGtao({ name: 'lagoon_bridge_deck', materialName: 'pale_stone' }), false);
  assert.equal(shouldExcludeObjectFromGtao({ name: 'lagoon_bank_wall', materialName: 'soil' }), false);
  assert.equal(shouldExcludeObjectFromGtao({ name: 'ocean_sidewalk_curb', materialName: 'stone' }), false);
  assert.equal(
    shouldExcludeObjectFromGtao({ name: 'palm_leaves', transparent: false, alphaTest: 0.45, opacity: 1 }),
    false
  );
  assert.equal(shouldExcludeObjectFromGtao({ name: 'building_frame', opacity: 1 }), false);
});

test('GTAO composite shader supports indirect-light attenuation and B&W debug mode', () => {
  assert.ok(GTAO_DIRECT_SUN_ATTENUATION > 0 && GTAO_DIRECT_SUN_ATTENUATION < 0.3);
  assert.ok(GTAO_STRENGTH >= 0.7 && GTAO_STRENGTH <= 1.0);
  assert.ok(GtaoCompositeShader.fragmentShader.includes('uDebugOnlyAo'));
  assert.ok(GtaoCompositeShader.fragmentShader.includes('uDirectSunAttenuation'));
  assert.ok(GtaoCompositeShader.fragmentShader.includes('0.99985'));
  assert.equal(resolveGtaoViewMode(true, false), 'on');
  assert.equal(resolveGtaoViewMode(true, true), 'ao_only');
  assert.equal(resolveGtaoViewMode(false, false), 'off');
  assert.equal(resolveGtaoViewMode(false, true), 'ao_only');
});
