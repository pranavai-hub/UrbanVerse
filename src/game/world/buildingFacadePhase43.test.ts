import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_FACADE_STYLES,
  ARCHITECTURAL_COLOUR_PALETTE,
  BuildingFacadeMaterialLibrary,
  EXTERIOR_SURFACE_MATERIALS,
  LOCATION_FACADE_COLOR_IDENTITIES,
  VICE_BAY_EXTERIOR_SIGNAGE_SPECS,
  auditBuildingFacadesAll17Locations,
  createBuildingSignageMesh,
} from './buildingFacadeMaterialSystem';

test('Phase 43: all 17 locations have realistic coordinated colour palettes and pass facade audit', () => {
  assert.equal(LOCATION_FACADE_COLOR_IDENTITIES.length, 17);
  assert.equal(Object.keys(ARCHITECTURAL_COLOUR_PALETTE).length, 15);
  assert.equal(Object.keys(EXTERIOR_SURFACE_MATERIALS).length, 10);
  assert.equal(ALL_FACADE_STYLES.length, 10);

  const report = auditBuildingFacadesAll17Locations();
  assert.equal(report.totalLocationsAudited, 17);
  assert.equal(report.passedLocations, 17);
  assert.equal(report.allPalettesHarmonic, true);

  for (const entry of report.entries) {
    assert.equal(entry.passed, true, `Location ${entry.locationName} failed Phase 43 facade audit`);
    assert.ok(entry.maxColourSaturation <= 0.52, `Overly saturated colour at ${entry.locationName}`);
    assert.equal(entry.roughnessValid, true);
    assert.equal(entry.signageReadable, true);
  }
});

test('Phase 43: shared facade material library caches materials, supports LOD & day/night illumination, and disposes cleanly', () => {
  const lib = new BuildingFacadeMaterialLibrary();

  const m1 = lib.getFacadeMaterial({
    locationId: 'vice_bay_city',
    style: 'contemporary_commercial',
    weathering: 'maintained',
    lod: 'high',
    colorVariantIndex: 0,
  });
  const m1Repeat = lib.getFacadeMaterial({
    locationId: 'vice_bay_city',
    style: 'contemporary_commercial',
    weathering: 'maintained',
    lod: 'high',
    colorVariantIndex: 0,
  });
  assert.strictEqual(m1, m1Repeat, 'Shared facade cache should return identical material instance');

  const mLow = lib.getFacadeMaterial({
    locationId: 'vice_bay_city',
    style: 'contemporary_commercial',
    weathering: 'maintained',
    lod: 'low',
    colorVariantIndex: 0,
  });
  assert.notStrictEqual(m1, mLow);

  // Day -> Night interior window emissive illumination transition
  lib.updateNightIllumination(0);
  assert.equal(m1.emissiveIntensity, 0);
  lib.updateNightIllumination(1);
  assert.ok(m1.emissiveIntensity > 0.35 && m1.emissiveIntensity <= 0.6);

  const metrics = lib.getMetrics();
  assert.equal(metrics.cachedMaterialCount, 2);
  assert.equal(metrics.allColorsRealistic, true);

  lib.dispose();
  assert.equal(lib.getMetrics().cachedMaterialCount, 0);
});

test('Phase 43: exterior signage specs generate flush mounted signage meshes cleanly', () => {
  assert.ok(VICE_BAY_EXTERIOR_SIGNAGE_SPECS.length >= 6);
  for (const item of VICE_BAY_EXTERIOR_SIGNAGE_SPECS) {
    const built = createBuildingSignageMesh(item.spec);
    assert.equal(built.group.children.length, 2);
    built.dispose();
  }
});
