import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  LOCATION_TREE_DISTRIBUTIONS,
  TREE_SPECIES_LIBRARY,
  TreeSpeciesStreamingSystem,
  auditTreeSpeciesPhase45,
  isTreePlacementClear,
} from './treeSpeciesSystem';

test('Phase 45: defines all 35 tree species across 5 botanical groups and covers all 17 locations with zero road/runway violations', () => {
  assert.equal(TREE_SPECIES_LIBRARY.length, 35);
  assert.equal(LOCATION_TREE_DISTRIBUTIONS.length, 17);

  const report = auditTreeSpeciesPhase45();
  assert.equal(report.totalSpecies, 35);
  assert.equal(report.speciesByGroup.tropical_coastal, 7);
  assert.equal(report.speciesByGroup.deciduous, 8);
  assert.equal(report.speciesByGroup.evergreen, 6);
  assert.equal(report.speciesByGroup.flowering_ornamental, 6);
  assert.equal(report.speciesByGroup.fruit_agricultural, 8);
  assert.equal(report.locationsCovered, 17);
  assert.equal(report.speciesUsedAcrossIsland, 35);
  assert.equal(report.roadOverlapCount, 0);
  assert.equal(report.runwayViolationCount, 0);
  assert.equal(report.floatingTreeCount, 0);
  assert.equal(report.allPassed, true);

  // Airport runway center must reject tree placement
  assert.equal(isTreePlacementClear(-17400, -2400), false);
});

test('Phase 45: chunk-streamed tree species system supports wind animation, seasonal tinting, mobile LOD cap, and clean disposal', () => {
  const scene = new THREE.Scene();
  const sys = new TreeSpeciesStreamingSystem(scene);

  // Stream around Evergreen Forest on desktop
  const s1 = sys.update(-6400, -7200, 1.5, 0.8, 'autumn', false);
  assert.equal(s1.totalSpeciesDefined, 35);
  assert.ok(s1.loadedCells >= 1);
  assert.equal(s1.currentWindStrength, 0.8);

  // Teleport to Paradise Beach on mobile -> old forest cells dispose cleanly
  const s2 = sys.update(-1550, -7500, 3.0, 1.1, 'summer', true);
  assert.ok(s2.disposedCellsTotal >= 1);
  assert.ok(s2.loadedCells <= 9);

  sys.dispose(scene);
  assert.equal(sys.getStats().loadedCells, 0);
});
