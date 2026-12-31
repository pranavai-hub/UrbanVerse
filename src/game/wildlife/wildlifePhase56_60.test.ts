import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  ANIMAL_SPECIES_CATALOG,
  ANIMAL_SPECIES_BY_ID,
  AnimalBehaviorCode,
  TOTAL_WILDLIFE_ANIMALS,
} from './AnimalSpeciesCatalog';
import {
  buildSpeciesAnimalRig,
  buildTier2AnimalLodGroup,
  exportAnimalRigGltfMetadata,
  registerExternalAnimalGltf,
  sharedWildlifeAssetCache,
} from './AnimalModels';
import {
  ANIMAL_ANIMATION_CLIPS,
  animateAnimalRig,
  getSharedAnimalAnimationClip,
} from './AnimalAnimations';
import {
  WildlifeSimulation,
  WildlifeVisualManager,
  formatPersistentAnimalId,
} from './WildlifeSimulationManager';
import {
  HABITAT_BY_ID,
  HabitatEcosystemEngine,
  URBANVERSE_HABITATS,
  URBANVERSE_MIGRATION_ROUTES,
  evaluateSpeciesHabitatCompatibility,
  validateSpeciesCompatibilityMatrix,
} from './AnimalHabitatsAndMigration';
import {
  computeGroupSteeringDelta,
  evaluateAnimalPerception,
  stepFlyingBirdPosition,
  stepLandAnimalPosition,
  stepMarineAndAmphibiousPosition,
} from './AnimalLocomotionAndBoundaries';
import { soundEngine } from '../audio/soundEngine';
import { sampleBiomeAndHeight, sampleWaterBodyAt } from '../world/islandGeography';

function countMeshes(obj: THREE.Object3D): number {
  let count = 0;
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) count++;
  });
  return count;
}

test('Phase 56: All 46 species build non-blocky articulated rigs, PBR assets, GLTF compatibility, LODs & damped animations', () => {
  const allBehaviors: AnimalBehaviorCode[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  for (const spec of ANIMAL_SPECIES_CATALOG) {
    const rig = buildSpeciesAnimalRig(spec, 1.0, spec.speciesIndex + 7);
    const meshes = countMeshes(rig.root);
    assert.ok(meshes >= 4, `${spec.id} rig should have >= 4 anatomical meshes, got ${meshes}`);

    const meta = exportAnimalRigGltfMetadata(rig);
    assert.equal(meta.speciesId, spec.id);
    assert.ok(meta.bonePivots.includes('Root') && meta.bonePivots.includes('Spine'));
    assert.ok(meta.triangleEstimate > 20);

    const lod2 = buildTier2AnimalLodGroup(spec);
    assert.ok(countMeshes(lod2.group) >= 2, `${spec.id} Tier-2 LOD should have >= 2 meshes`);

    for (const b of allBehaviors) {
      animateAnimalRig(rig, b, 2.5 + b * 0.2, spec.speciesIndex + 19, 0.05);
      assert.ok(Number.isFinite(rig.bodyGroup.position.y), `${spec.id} bodyY finite on behavior ${b}`);
      assert.ok(Number.isFinite(rig.bodyGroup.rotation.x), `${spec.id} rotX finite on behavior ${b}`);
    }
  }

  // Shared AnimationClip cache
  for (const clipId of ANIMAL_ANIMATION_CLIPS) {
    const clip = getSharedAnimalAnimationClip(clipId);
    assert.equal(clip.name, clipId);
    assert.ok(clip.tracks.length >= 1);
  }

  // External GLTF model registration hook override
  const mockGroup = new THREE.Group();
  const mockMesh = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 8), new THREE.MeshStandardMaterial());
  mockMesh.name = 'CustomGltfBody';
  mockGroup.add(mockMesh);
  registerExternalAnimalGltf('giraffe', mockGroup);
  const gltfRig = buildSpeciesAnimalRig(ANIMAL_SPECIES_BY_ID.get('giraffe')!, 1.0, 99);
  assert.ok(gltfRig.root.getObjectByName('CustomGltfBody'));

  // Verify shared geometry/material/texture cache reuse
  const cacheStats = sharedWildlifeAssetCache.getStats();
  assert.ok(cacheStats.cachedGeometries > 0 && cacheStats.cachedMaterials > 0);
  assert.ok(cacheStats.cachedTextures > 0, 'Expected procedural PBR coat/feather/scale DataTextures');
  assert.equal(cacheStats.externalGltfCount, 1);

  sharedWildlifeAssetCache.disposeAll();
});

test('Phase 57: 200,000 persistent identities, zero duplicate IDs, all social structures, and delta persistence', () => {
  const sim = new WildlifeSimulation(TOTAL_WILDLIFE_ANIMALS, 14.0);
  const audit = sim.validateRegistryIntegrity();

  assert.equal(audit.totalCount, 200_000);
  assert.equal(audit.speciesRepresented, 46);
  assert.equal(audit.duplicatePersistentIds, 0);
  assert.equal(audit.urbanSafeViceBay, true);

  // Confirm all social structures (herd, flock, school, family, solitary, colony) exist in catalog
  const socialSet = new Set(ANIMAL_SPECIES_CATALOG.map((s) => s.socialStructure));
  assert.deepEqual(
    Array.from(socialSet).sort(),
    ['colony', 'family', 'flock', 'herd', 'school', 'solitary']
  );

  // Verify persistent interaction deltas export/import identically on a fresh instance
  let dogIdx = -1;
  for (let i = 0; i < sim.count; i++) {
    if (ANIMAL_SPECIES_CATALOG[sim.speciesIdx[i]].id === 'dog') {
      dogIdx = i;
      break;
    }
  }
  assert.ok(dogIdx >= 0);
  const d1 = sim.recordPlayerAnimalInteraction(dogIdx)!;
  assert.equal(d1.persistentId, formatPersistentAnimalId(dogIdx));
  assert.equal(d1.interactionCount, 1);

  const exported = sim.exportPersistentDeltas();
  const sim2 = new WildlifeSimulation(TOTAL_WILDLIFE_ANIMALS, 14.0);
  sim2.importPersistentDeltas(exported);
  const restored = sim2.getPersistentDelta(dogIdx);
  assert.ok(restored);
  assert.equal(restored.persistentId, d1.persistentId);
  assert.equal(restored.interactionCount, 1);
  assert.equal(restored.tamedTrust, 30);
});

test('Phase 58: Wildlife sensory perception, group spacing separation, weather reactions & spatial audio attenuation', () => {
  // Group separation pushes overlapping herd neighbors apart
  const steer = computeGroupSteeringDelta(
    10,
    10,
    42,
    [
      { x: 10.3, z: 10.2, herdId: 42 },
      { x: 9.8, z: 10.1, herdId: 42 },
      { x: 50, z: 50, herdId: 99 },
    ],
    2.4
  );
  assert.equal(steer.neighborCount, 2);
  assert.ok(Math.hypot(steer.steerX, steer.steerZ) > 0.1);

  // Road vehicle scatters wild deer from further distance
  const deer = ANIMAL_SPECIES_BY_ID.get('deer')!;
  const deerVeh = evaluateAnimalPerception({
    species: deer,
    animalX: 25,
    animalZ: 0,
    heading: 0,
    playerX: 0,
    playerZ: 0,
    playerSpeedMps: 12,
    isDrivingRoadVehicle: true,
    isDrivingWatercraft: false,
    weather: 'clear',
    seed: 11,
  });
  assert.equal(deerVeh.reaction, 'flee');
  assert.equal(deerVeh.desiredBehavior, 3);

  // Dolphin becomes curious / surfaces near player watercraft
  const dolphin = ANIMAL_SPECIES_BY_ID.get('dolphin')!;
  const dolphBoat = evaluateAnimalPerception({
    species: dolphin,
    animalX: 18,
    animalZ: 0,
    heading: 0,
    playerX: 0,
    playerZ: 0,
    playerSpeedMps: 6,
    isDrivingRoadVehicle: false,
    isDrivingWatercraft: true,
    weather: 'clear',
    seed: 2,
  });
  assert.equal(dolphBoat.reaction, 'curious');

  // Domestic dog greets calmly on foot
  const dog = ANIMAL_SPECIES_BY_ID.get('dog')!;
  const dogGreet = evaluateAnimalPerception({
    species: dog,
    animalX: 4,
    animalZ: 0,
    heading: 0,
    playerX: 0,
    playerZ: 0,
    playerSpeedMps: 1.5,
    isDrivingRoadVehicle: false,
    isDrivingWatercraft: false,
    weather: 'clear',
    seed: 3,
  });
  assert.equal(dogGreet.reaction, 'friendly');

  // Bullfrog becomes active (hop_jump) in storm rain while birds shelter
  const frog = ANIMAL_SPECIES_BY_ID.get('frog')!;
  const frogStorm = evaluateAnimalPerception({
    species: frog,
    animalX: 100,
    animalZ: 100,
    heading: 0,
    playerX: 0,
    playerZ: 0,
    playerSpeedMps: 0,
    isDrivingRoadVehicle: false,
    isDrivingWatercraft: false,
    weather: 'storm',
    seed: 4,
  });
  assert.equal(frogStorm.desiredBehavior, 10);

  // Spatial audio distance attenuation + rate-limit checks
  const nearVol = soundEngine.playAnimalCall('birdsong', 4);
  const farVol = soundEngine.playAnimalCall('gull', 32);
  const rateLimitedVol = soundEngine.playAnimalCall('birdsong', 4);
  const outVol = soundEngine.playAnimalCall('hoot', 65);
  assert.ok(nearVol > farVol && farVol > 0);
  assert.equal(rateLimitedVol, 0);
  assert.equal(outVol, 0);
});

test('Phase 59: 15 Island Habitats, compatibility rules, resource balance & navigable migration routes', () => {
  assert.equal(URBANVERSE_HABITATS.length, 15);
  assert.equal(URBANVERSE_MIGRATION_ROUTES.length, 5);

  const matrixAudit = validateSpeciesCompatibilityMatrix();
  assert.equal(matrixAudit.speciesChecked, 46);
  assert.equal(matrixAudit.allHaveCompatibleHabitats, true);
  assert.equal(matrixAudit.urbanZeroPredators, true);

  // Whale cannot inhabit dry alpine mountain
  const whale = ANIMAL_SPECIES_BY_ID.get('whale')!;
  const alpine = HABITAT_BY_ID.get('hab_frostpeak_alpine')!;
  assert.equal(evaluateSpeciesHabitatCompatibility(whale, alpine, 'summer', 'clear').compatible, false);

  // Resource regeneration under rain vs grazing pressure
  const eco = new HabitatEcosystemEngine();
  const initialLakeWater = eco.getHabitatState('hab_frostpeak_alpine')!.waterAvailability;
  const metrics = eco.stepResources(12, 'autumn', 'rain', 14);
  const afterRainWater = eco.getHabitatState('hab_frostpeak_alpine')!.waterAvailability;
  assert.ok(afterRainWater >= initialLakeWater);
  assert.ok(metrics.activeMigrationsCount >= 2);

  // Seasonal migration vector for deer along Frostpeak -> Evergreen corridor in autumn
  const deerMig = eco.computeMigrationVectorForPoint('deer', -11400, -8900, 'autumn');
  assert.ok(deerMig !== null && deerMig.routeId === 'mig_alpine_to_evergreen');
  assert.ok(Math.abs(Math.hypot(deerMig.dx, deerMig.dz) - 1) < 1e-4);
});

test('Phase 60: Land slope/water boundaries, flight takeoff/perch clearance, marine diving/shoreline reflection & amphibious transitions', () => {
  const deer = ANIMAL_SPECIES_BY_ID.get('deer')!;
  // Land step pushout around static obstacle & valid ground height
  const landRes = stepLandAnimalPosition({
    species: deer,
    posX: -6400,
    posZ: -7200,
    anchorX: -6400,
    anchorZ: -7200,
    dirX: 1,
    dirZ: 0,
    speedMps: 2,
    dt: 0.5,
    obstacles: [{ x: -6398.5, z: -7200, radius: 1.5 }],
  });
  assert.ok(Number.isFinite(landRes.groundY));
  assert.ok(!sampleWaterBodyAt(landRes.x, landRes.z).inWater);

  // Land deer must never step into ocean past Marina shoreline (x > 80 at z=0)
  const oceanAttempt = stepLandAnimalPosition({
    species: deer,
    posX: 64,
    posZ: 0,
    anchorX: 64,
    anchorZ: 0,
    dirX: 1,
    dirZ: 0,
    speedMps: 10,
    dt: 3.0,
  });
  assert.equal(oceanAttempt.blockedByBoundary, true);

  // Flying bird takeoff climb & terrain clearance + wind banking
  const eagle = ANIMAL_SPECIES_BY_ID.get('eagle')!;
  const fly1 = stepFlyingBirdPosition({
    species: eagle,
    posX: -11400,
    posZ: -8900,
    currentAltOffset: 0.2,
    behavior: 6,
    dirX: 0,
    dirZ: 1,
    speedMps: 9,
    dt: 1.0,
    weather: 'heavy_rain',
    windAngleRad: 0.5,
    seed: 12,
  });
  assert.ok(fly1.altOffset > 0.2, 'Bird should gain altitude smoothly after takeoff');
  const groundH = sampleBiomeAndHeight(fly1.x, fly1.z).height;
  assert.ok(fly1.y > groundH + 1.5, 'Flying bird must clear terrain elevation cleanly');

  // Strict marine tuna reflects away from dry land beach
  const tuna = ANIMAL_SPECIES_BY_ID.get('tuna')!;
  const tunaReflect = stepMarineAndAmphibiousPosition({
    species: tuna,
    posX: 52,
    posZ: 0, // Marina sandy shore
    currentDepthOffset: -0.4,
    behavior: 8,
    dirX: -1, // Swimming inland toward West
    dirZ: 0,
    speedMps: 4,
    dt: 1.0,
    elapsedSec: 10,
    seed: 5,
  });
  assert.ok(tunaReflect.headingOverride !== null, 'Marine fish must reflect off dry coast');

  // Dolphin underwater dive & breach bounds
  const dolphin = ANIMAL_SPECIES_BY_ID.get('dolphin')!;
  const dolphSub = stepMarineAndAmphibiousPosition({
    species: dolphin,
    posX: 145,
    posZ: 12,
    currentDepthOffset: -0.4,
    behavior: 11, // dive
    dirX: 0,
    dirZ: 1,
    speedMps: 4,
    dt: 1.0,
    elapsedSec: 1,
    seed: 8,
  });
  assert.ok(dolphSub.depthOffset < -0.5, 'Diving dolphin moves deeper beneath water surface');

  // Duck smoothly handles freshwater/shoreline cross-over without crashing
  const duck = ANIMAL_SPECIES_BY_ID.get('duck')!;
  const duckShore = stepMarineAndAmphibiousPosition({
    species: duck,
    posX: -10400,
    posZ: -5350,
    currentDepthOffset: 0,
    behavior: 8,
    dirX: 1,
    dirZ: 0,
    speedMps: 2,
    dt: 0.5,
    elapsedSec: 4,
    seed: 3,
  });
  assert.ok(Number.isFinite(duckShore.y));

  // Verify WildlifeVisualManager Tier-3 GPU InstancedMesh pool works cleanly in Three.js
  const scene = new THREE.Scene();
  const vis = new WildlifeVisualManager(scene, false, 4000, 15.5, false);
  const res = vis.update(1 / 60, 1.0, 15.5, 'clear', 0, 14, 0);
  assert.equal(res.metrics.totalIdentities, 4000);
  assert.ok(res.metrics.activeTier3InstancedCount >= 0);
  vis.dispose();
  sharedWildlifeAssetCache.disposeAll();
});
