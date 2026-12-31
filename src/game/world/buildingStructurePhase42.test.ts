import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_BUILDING_CATEGORIES,
  ALL_BUILDING_SHAPES,
  ALL_ROOF_DESIGNS,
  LOCATION_ARCHITECTURAL_PROFILES,
  buildArchitecturalBuildingMesh,
  createDefaultArchitecturalMaterials,
  validateBuildingStructuresAll17Locations,
} from './architecturalStructureSystem';

test('Phase 42: all 17 locations, 12 building shapes, 8 roof designs, and 6 categories pass structural validation', () => {
  assert.equal(LOCATION_ARCHITECTURAL_PROFILES.length, 17);
  assert.equal(ALL_BUILDING_SHAPES.length, 12);
  assert.equal(ALL_ROOF_DESIGNS.length, 8);
  assert.equal(ALL_BUILDING_CATEGORIES.length, 6);

  const report = validateBuildingStructuresAll17Locations();
  assert.equal(report.totalLocationsCovered, 17);
  assert.equal(report.totalBlueprintsValidated, 17);
  assert.equal(report.passedBlueprints, 17);
  assert.equal(report.shapesCovered, 12);
  assert.equal(report.roofsCovered, 8);
  assert.equal(report.categoriesCovered, 6);

  for (const entry of report.entries) {
    assert.equal(entry.passed, true, `Blueprint ${entry.blueprintId} failed structural check`);
    assert.equal(entry.foundationGrounded, true);
    assert.equal(entry.floorAlignmentValid, true);
    assert.equal(entry.entranceAccessible, true);
    assert.equal(entry.collisionValid, true);
    assert.equal(entry.lodReductionValid, true);
  }
});

test('Phase 42: building LOD tiers progressively reduce geometry and dispose cleanly', () => {
  const mats = createDefaultArchitecturalMaterials();
  const built = buildArchitecturalBuildingMesh(
    {
      id: 'test_vice_bay_mixed_use',
      name: 'Vice Bay Coastal Residence',
      locationId: 'vice_bay_city',
      category: 'residential',
      shape: 'u_shaped',
      roof: 'flat_parapet',
      position: { x: 24, y: 0, z: -48 },
      rotationY: 0,
      widthM: 18,
      depthM: 12,
      floors: 5,
      floorHeightM: 3.3,
      foundationHeightM: 0.5,
      foundationSinkM: 0.7,
      wallThicknessM: 0.35,
      hasBalconies: true,
      hasEntranceCanopy: true,
      hasAccessibleRamp: true,
      hasExteriorStaircase: true,
      hasRooftopMechanical: true,
      entranceSide: 'south',
      entranceWidthM: 2.2,
      entranceHeightM: 2.7,
      enterableCompatible: true,
    },
    mats
  );

  assert.equal(built.lod.levels.length, 3);
  assert.ok(built.triangleCounts.near > built.triangleCounts.medium);
  assert.ok(built.triangleCounts.medium >= built.triangleCounts.far);
  assert.ok(built.meshCounts.near > built.meshCounts.far);
  assert.ok(built.collisionBounds.minY < 0); // Sunk foundation prevents floating
  assert.equal(built.collisionBounds.entranceCorridorClear, true);

  built.dispose();
  mats.foundationMat.dispose();
  mats.wallMat.dispose();
  mats.trimMat.dispose();
  mats.roofMat.dispose();
  mats.glassMat.dispose();
  mats.frameMat.dispose();
  mats.doorMat.dispose();
  mats.metalMat.dispose();
});
