import assert from 'node:assert/strict';
import test from 'node:test';
import {
  UNIFIED_PBR_MATERIAL_SPECS,
  UNIFIED_PBR_SPEC_MAP,
  UnifiedPbrMaterialLibrary,
  VEHICLE_PBR_ROUGHNESS,
  auditPbrMaterialsPhase47,
} from './pbrMaterialSystem';

test('Phase 47: unified PBR library defines 48 physically calibrated materials across all 6 asset domains', () => {
  assert.equal(UNIFIED_PBR_MATERIAL_SPECS.length, 48);

  const report = auditPbrMaterialsPhase47();
  assert.equal(report.totalSpecs, 48);
  assert.equal(report.domainsCovered, 6);
  assert.equal(report.specsByDomain.building, 10);
  assert.equal(report.specsByDomain.road_transport, 9);
  assert.equal(report.specsByDomain.terrain_natural, 8);
  assert.equal(report.specsByDomain.water_coastal, 5);
  assert.equal(report.specsByDomain.vehicle_character, 9);
  assert.equal(report.specsByDomain.vegetation, 7);
  assert.equal(report.dielectricViolations, 0);
  assert.equal(report.metalViolations, 0);
  assert.equal(report.glassViolations, 0);
  assert.equal(report.duplicateCacheMisses, 0);
  assert.equal(report.disposedCleanly, true);
  assert.equal(report.allPassed, true);
});

test('Phase 47: calibrated vehicle PBR roughness values match exact spec (paint 0.36, chrome 0.16, leather 0.56, tires 0.88)', () => {
  assert.equal(VEHICLE_PBR_ROUGHNESS.carPaint, 0.36);
  assert.equal(VEHICLE_PBR_ROUGHNESS.chrome, 0.16);
  assert.equal(VEHICLE_PBR_ROUGHNESS.leather, 0.56);
  assert.equal(VEHICLE_PBR_ROUGHNESS.tires, 0.88);

  assert.equal(UNIFIED_PBR_SPEC_MAP.get('veh_automotive_paint')?.roughness, 0.36);
  assert.equal(UNIFIED_PBR_SPEC_MAP.get('veh_brushed_chrome')?.roughness, 0.16);
  assert.equal(UNIFIED_PBR_SPEC_MAP.get('veh_cabin_leather')?.roughness, 0.56);
  assert.equal(UNIFIED_PBR_SPEC_MAP.get('veh_rubber_tyre')?.roughness, 0.88);

  const lib = new UnifiedPbrMaterialLibrary();
  assert.equal(lib.getMaterial('veh_automotive_paint').roughness, 0.36);
  assert.equal(lib.getMaterial('veh_brushed_chrome').roughness, 0.16);
  assert.equal(lib.getMaterial('veh_cabin_leather').roughness, 0.56);
  assert.equal(lib.getMaterial('veh_rubber_tyre').roughness, 0.88);
  lib.dispose();
});

test('Phase 47: deduplicating PBR cache shares materials, supports LOD variants, and disposes cleanly', () => {
  const lib = new UnifiedPbrMaterialLibrary();
  const hi1 = lib.getMaterial('road_asphalt_highway', { lod: 'high' });
  const hi2 = lib.getMaterial('road_asphalt_highway', { lod: 'high' });
  const lo = lib.getMaterial('road_asphalt_highway', { lod: 'low' });

  assert.strictEqual(hi1, hi2);
  assert.notStrictEqual(hi1, lo);
  assert.equal(lib.getStats().cachedMaterialsCount, 2);
  assert.equal(lib.getStats().allMaterialsPhysicallyValid, true);

  lib.dispose();
  assert.equal(lib.getStats().cachedMaterialsCount, 0);
  assert.equal(lib.getStats().allocatedTexturesCount, 0);
});
