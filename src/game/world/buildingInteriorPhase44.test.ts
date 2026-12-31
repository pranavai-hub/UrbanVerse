import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  ALL_INTERIOR_ASSET_CATEGORIES,
  BUILDING_INTERIOR_LAYOUT_TEMPLATES,
  BuildingInteriorStreamingManager,
  auditBuildingInteriorsPhase44,
  inspectAll17LocationBuildings,
} from './buildingInteriorSystem';

test('Phase 44: inspects all buildings across all 17 locations and covers all 14 building types & 10 furniture categories', () => {
  const census = inspectAll17LocationBuildings();
  assert.ok(census.totalInspected > 5500);
  assert.ok(census.detailedEnterableCount >= 100);
  assert.ok(census.modularReusableCount >= 50);
  assert.ok(census.exteriorShellCount >= 5000);

  assert.equal(Object.keys(BUILDING_INTERIOR_LAYOUT_TEMPLATES).length, 14);
  assert.equal(ALL_INTERIOR_ASSET_CATEGORIES.length, 10);

  const report = auditBuildingInteriorsPhase44();
  assert.equal(report.locationsCovered, 17);
  assert.equal(report.buildingTypesCovered, 14);
  assert.equal(report.assetCategoriesCovered, 10);
  assert.equal(report.floatingFurnitureCount, 0);
  assert.equal(report.corridorViolationsCount, 0);
  assert.equal(report.allPassed, true);
});

test('Phase 44: interior streaming loads nearby enterable interiors, enforces furniture collision, and unloads/disposes when player leaves', () => {
  const scene = new THREE.Scene();
  const mgr = new BuildingInteriorStreamingManager(scene);

  // Near Vice Bay Coral Mall & Veridian Lofts
  const s1 = mgr.update(-42, 18, false);
  assert.ok(s1.currentlyLoadedInteriors >= 1 && s1.currentlyLoadedInteriors <= 5);
  assert.ok(s1.loadedPropsCount >= 5);
  assert.ok(s1.activeCollidersCount >= 4);

  // Move far away across the island -> previous Vice Bay interiors must unload & dispose
  const s2 = mgr.update(-17400, -2400, true);
  assert.ok(s2.totalDisposedInteriors >= 1);
  assert.ok(s2.currentlyLoadedInteriors <= 3); // Mobile cap = 3

  // Collision resolver returns valid finite coordinates
  const res = mgr.resolveInteriorCollision(-42, 0.2, 18, 0.35);
  assert.ok(Number.isFinite(res.x) && Number.isFinite(res.z));

  mgr.dispose(scene);
  assert.equal(mgr.getStats().currentlyLoadedInteriors, 0);
});
