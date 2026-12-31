import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  ENVIRONMENTAL_MATERIAL_SPECS,
  EnvironmentMaterialLibrary,
  LOCATION_ENVIRONMENT_IDENTITIES,
  RealisticEnvironmentDetailSystem,
  auditEnvironmentAll17Locations,
  evaluateGeographicalTransition,
  generateCellEnvironmentalPlacements,
} from './realisticEnvironmentSystem';

test('Phase 41: all 17 primary UrbanVerse locations have distinct environmental identities and pass full audit', () => {
  assert.equal(LOCATION_ENVIRONMENT_IDENTITIES.length, 17);
  const uniqueIds = new Set(LOCATION_ENVIRONMENT_IDENTITIES.map((l) => l.locationId));
  assert.equal(uniqueIds.size, 17);

  const report = auditEnvironmentAll17Locations();
  assert.equal(report.totalLocationsAudited, 17);
  assert.equal(report.passedLocations, 17);
  assert.equal(report.materialLibraryCount, 12);
  assert.equal(report.allMaterialsCalibrated, true);

  for (const entry of report.entries) {
    assert.equal(entry.passed, true, `Location ${entry.name} failed environment audit`);
    assert.equal(entry.floatingPropsCount, 0, `Floating props detected at ${entry.name}`);
    assert.equal(entry.roadOverlapPropsCount, 0, `Road-overlapping props detected at ${entry.name}`);
  }
});

test('Phase 41: geographical transitions blend smoothly without abrupt terrain surface discontinuities', () => {
  const viceBayCore = evaluateGeographicalTransition(0, 14);
  const viceBayMid = evaluateGeographicalTransition(420, 260);
  const viceBayOuter = evaluateGeographicalTransition(980, 620);

  assert.equal(viceBayCore.nearestLocationId, 'vice_bay_city');
  assert.ok(viceBayCore.blendWeight > viceBayMid.blendWeight);
  assert.ok(viceBayMid.blendWeight >= viceBayOuter.blendWeight);

  const frostpeak = evaluateGeographicalTransition(-11400, -8900);
  assert.equal(frostpeak.nearestLocationId, 'frostpeak_mountains');
  assert.equal(frostpeak.dominantSurface, 'rock');
  assert.ok(frostpeak.elevationM > 200);

  const paradise = evaluateGeographicalTransition(-1550, -7500);
  assert.equal(paradise.nearestLocationId, 'paradise_beach');
  assert.ok(paradise.dominantSurface === 'sand' || paradise.dominantSurface === 'wet_sand');
});

test('Phase 41: PBR environmental material library covers all 12 natural/urban materials and supports weather wetness', () => {
  const expected = [
    'soil',
    'sand',
    'wet_sand',
    'grass',
    'rock',
    'concrete',
    'asphalt',
    'stone',
    'wood',
    'mud',
    'gravel',
    'coastal_rock',
  ] as const;

  const lib = new EnvironmentMaterialLibrary();
  const dryMetrics = lib.getMetrics();
  assert.equal(dryMetrics.materialCount, expected.length);
  assert.equal(dryMetrics.allRoughnessPhysicallyValid, true);

  const dryAsphaltRough = lib.get('asphalt').roughness;
  const drySoilRough = lib.get('soil').roughness;
  assert.equal(dryAsphaltRough, ENVIRONMENTAL_MATERIAL_SPECS.asphalt.dryRoughness);

  lib.applyWeatherWetness(0.9);
  assert.ok(lib.get('asphalt').roughness < dryAsphaltRough);
  assert.ok(lib.get('soil').roughness < drySoilRough);
  assert.equal(lib.getMetrics().weatherWetnessApplied, 0.9);

  lib.dispose();
});

test('Phase 41: chunk-streamed detail system supports desktop/mobile LOD, culling, and proper cell disposal', () => {
  const scene = new THREE.Scene();
  const detailSystem = new RealisticEnvironmentDetailSystem(scene);

  // Stream around Evergreen Forest (desktop mode)
  const stats1 = detailSystem.update(-6400, -7200, false);
  assert.ok(stats1.loadedCells > 0);
  assert.equal(stats1.sharedMaterialsCount, 12);

  // Move across the island to Westridge Cliffs -> previous cells must unload and dispose
  const stats2 = detailSystem.update(-21400, -800, true);
  assert.ok(stats2.disposedCellsTotal > 0);
  assert.ok(stats2.loadedCells <= 9); // Mobile/software-GL radius=1 cap

  // Verify grounded prop placement around Frostpeak mountain terrain
  const alpineProps = generateCellEnvironmentalPlacements(Math.floor(-11400 / 256), Math.floor(-8900 / 256), 0);
  for (const prop of alpineProps) {
    assert.ok(prop.y <= prop.groundY + prop.scaleY + 0.35);
  }

  detailSystem.dispose(scene);
  assert.equal(detailSystem.getStats().loadedCells, 0);
});
