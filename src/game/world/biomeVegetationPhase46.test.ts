import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  ALL_BIOME_PLANT_CATEGORIES,
  ALL_NATURAL_BIOMES,
  BiomeVegetationStreamingSystem,
  LOCATION_BIOME_VEGETATION_PROFILES,
  auditBiomeVegetationPhase46,
} from './biomeVegetationSystem';

test('Phase 46: covers all 6 natural biomes, 8 plant categories, and 17 locations with zero floating/buried/road overlaps', () => {
  assert.equal(ALL_NATURAL_BIOMES.length, 6);
  assert.equal(ALL_BIOME_PLANT_CATEGORIES.length, 8);
  assert.equal(LOCATION_BIOME_VEGETATION_PROFILES.length, 17);

  const report = auditBiomeVegetationPhase46();
  assert.equal(report.biomesCovered, 6);
  assert.equal(report.plantCategoriesCovered, 8);
  assert.equal(report.locationsCovered, 17);
  assert.equal(report.floatingPlantsCount, 0);
  assert.equal(report.buriedPlantsCount, 0);
  assert.equal(report.roadOverlapCount, 0);
  assert.equal(report.steepSlopeViolations, 0);
  assert.equal(report.allPassed, true);
});

test('Phase 46: biome vegetation streaming applies wind sway & rain wetness, enforces mobile LOD cap, and disposes cleanly', () => {
  const scene = new THREE.Scene();
  const veg = new BiomeVegetationStreamingSystem(scene);

  const s1 = veg.update(-10400, -5350, 2.0, 0.7, 0.65, false); // Zenith Lake wetlands
  assert.equal(s1.biomesSupported, 6);
  assert.equal(s1.plantCategoriesSupported, 8);
  assert.ok(s1.loadedCells >= 1);
  assert.equal(s1.rainWetness, 0.65);

  // Move to Greenfield Farms on mobile -> old wetland cells dispose cleanly
  const s2 = veg.update(-3600, 6600, 4.0, 0.4, 0.1, true);
  assert.ok(s2.disposedCellsTotal >= 1);
  assert.ok(s2.loadedCells <= 9);

  veg.dispose(scene);
  assert.equal(veg.getStats().loadedCells, 0);
});
