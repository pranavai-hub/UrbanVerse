import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  ANIMAL_SPECIES_CATALOG,
  ANIMAL_SPECIES_BY_ID,
  AnimalSpeciesId,
  TOTAL_WILDLIFE_ANIMALS,
} from './AnimalSpeciesCatalog';
import { WildlifeSimulation } from './WildlifeSimulationManager';
import { buildSpeciesAnimalRig, sharedWildlifeAssetCache } from './AnimalModels';
import { animateAnimalRig } from './AnimalAnimations';
import { isPointOnIslandLand, sampleBiomeAndHeight, sampleWaterBodyAt } from '../world/islandGeography';
import { AnimalManager } from '../environment/AnimalManager';

test('AnimalSpeciesCatalog covers all 46 requested species summing strictly to 200,000 animals', () => {
  const expectedSpecies: AnimalSpeciesId[] = [
    'deer',
    'wild_boar',
    'fox',
    'rabbit',
    'squirrel',
    'monkey',
    'elephant',
    'giraffe',
    'wolf',
    'bear',
    'wild_cat',
    'dog',
    'cat',
    'cattle',
    'horse',
    'goat',
    'sheep',
    'pig',
    'chicken',
    'songbird',
    'seagull',
    'duck',
    'goose',
    'eagle',
    'hawk',
    'owl',
    'pigeon',
    'crow',
    'sparrow',
    'parrot',
    'peacock',
    'heron',
    'turtle',
    'tortoise',
    'lizard',
    'frog',
    'snake',
    'fish',
    'tuna',
    'dolphin',
    'whale',
    'seal',
    'sea_turtle',
    'crab',
    'octopus',
    'starfish',
  ];

  assert.equal(ANIMAL_SPECIES_CATALOG.length, 46);
  for (const id of expectedSpecies) {
    assert.ok(ANIMAL_SPECIES_BY_ID.has(id), `Expected species '${id}' in catalog`);
  }

  const totalPop = ANIMAL_SPECIES_CATALOG.reduce((sum, s) => sum + s.populationCount, 0);
  assert.equal(totalPop, TOTAL_WILDLIFE_ANIMALS);
  assert.equal(TOTAL_WILDLIFE_ANIMALS, 200_000);
});

test('Wildlife progressive scale benchmarks (1k -> 10k -> 100k -> 200k) and full 200k habitat biome verification', () => {
  const scales = [1_000, 10_000, 100_000, TOTAL_WILDLIFE_ANIMALS];
  const rows: Array<{
    scale: number;
    initMs: number;
    soaMB: number;
    viceBayMs: number;
    sanctuaryMs: number;
    ranchMs: number;
  }> = [];

  let fullSim: WildlifeSimulation | null = null;
  for (const scale of scales) {
    const t0 = performance.now();
    const sim = new WildlifeSimulation(scale, 15.5);
    const initMs = Number((performance.now() - t0).toFixed(2));

    sim.step(1 / 60, 15.5, 'clear', 0, 14, 0);
    const mVB = sim.step(1 / 60, 15.5, 'clear', 0, 14, 0);
    const mRW = sim.step(1 / 60, 15.5, 'clear', -28500, -13500, 0);
    const mGP = sim.step(1 / 60, 15.5, 'clear', -23500, 13500, 0);

    assert.equal(
      mVB.tier1Full3DCount +
        mVB.tier2Simplified3DCount +
        mVB.tier3HerdSimulatedCount +
        mVB.tier4StatisticalCount,
      scale
    );

    const soaMB = Number((mVB.soaMemoryBytes / (1024 * 1024)).toFixed(2));
    rows.push({
      scale,
      initMs,
      soaMB,
      viceBayMs: mVB.lastStepDurationMs,
      sanctuaryMs: mRW.lastStepDurationMs,
      ranchMs: mGP.lastStepDurationMs,
    });

    if (scale === TOTAL_WILDLIFE_ANIMALS) {
      fullSim = sim;
      assert.ok(initMs < 4000, `200k wildlife init took too long: ${initMs}ms`);
      assert.ok(soaMB < 20, `200k wildlife SOA memory exceeded budget: ${soaMB}MB`);
      assert.ok(mVB.lastStepDurationMs < 15, `Vice Bay wildlife step too slow: ${mVB.lastStepDurationMs}ms`);
    }
  }

  // Audit every single one of the 200,000 animals for strict ecological biome constraints
  let oceanElephants = 0;
  let dryMarine = 0;
  let offIslandQuadrupeds = 0;
  for (let i = 0; i < fullSim!.count; i++) {
    const spec = ANIMAL_SPECIES_CATALOG[fullSim!.speciesIdx[i]];
    const x = fullSim!.posX[i];
    const z = fullSim!.posZ[i];
    const wb = sampleWaterBodyAt(x, z);
    const bio = sampleBiomeAndHeight(x, z);
    if (spec.id === 'elephant' && (wb.inWater || bio.biome === 'ocean')) oceanElephants++;
    if (spec.waterPreference === 'marine' && !wb.inWater && bio.biome !== 'ocean') dryMarine++;
    if (spec.locomotion === 'quadruped' && !isPointOnIslandLand(x, z)) offIslandQuadrupeds++;
  }

  assert.equal(oceanElephants, 0, 'Elephants must never spawn in the ocean');
  assert.equal(dryMarine, 0, 'Strict marine animals must strictly inhabit ocean, lake, or river water');
  assert.equal(offIslandQuadrupeds, 0, 'Land quadrupeds must remain on valid island land');

  console.log('Wildlife Progressive Benchmarks:', JSON.stringify(rows));
});

test('Species-specific 3D rigs, ecological animations, and non-violent flee behavior work cleanly', () => {
  const elephantRig = buildSpeciesAnimalRig(ANIMAL_SPECIES_BY_ID.get('elephant')!, 1.0, 11);
  const deerRig = buildSpeciesAnimalRig(ANIMAL_SPECIES_BY_ID.get('deer')!, 1.0, 22);
  const duckRig = buildSpeciesAnimalRig(ANIMAL_SPECIES_BY_ID.get('duck')!, 1.0, 33);
  const fishRig = buildSpeciesAnimalRig(ANIMAL_SPECIES_BY_ID.get('fish')!, 1.0, 44);
  const dogRig = buildSpeciesAnimalRig(ANIMAL_SPECIES_BY_ID.get('dog')!, 1.0, 55);

  assert.ok(elephantRig.trunkPivot && elephantRig.headPivot);
  assert.ok(deerRig.headPivot && deerRig.headPivot.children.length >= 2);
  assert.ok(duckRig.leftWing && duckRig.rightWing);
  assert.ok(fishRig.tailPivot);
  assert.ok(dogRig.legs.length === 4 && dogRig.tailPivot);

  animateAnimalRig(elephantRig, 1, 1.5, 11, 0.05);
  assert.ok(Number.isFinite(elephantRig.trunkPivot!.rotation.x));
  animateAnimalRig(duckRig, 6, 2.0, 33, 0.25);
  assert.ok(Math.abs(duckRig.leftWing!.rotation.z) > 0.01);
  animateAnimalRig(fishRig, 8, 2.0, 44, 0.05);
  assert.ok(Math.abs(fishRig.tailPivot!.rotation.y) > 0.01);

  const sim = new WildlifeSimulation(1000, 15.5);
  let wildDeerIdx = -1;
  for (let i = 0; i < sim.count; i++) {
    if (ANIMAL_SPECIES_CATALOG[sim.speciesIdx[i]].id === 'deer') {
      wildDeerIdx = i;
      break;
    }
  }
  assert.ok(wildDeerIdx >= 0);
  const dx = sim.posX[wildDeerIdx];
  const dz = sim.posZ[wildDeerIdx];
  sim.step(1 / 60, 15.5, 'clear', dx - 2.0, dz, 8.0);
  assert.equal(sim.behaviorState[wildDeerIdx], 3, 'Wild deer should flee when player sprints right next to it');

  const scene = new THREE.Scene();
  const mgr = new AnimalManager(scene, true, 5000, false);
  const metrics = mgr.update(1 / 60, 1.0, 0, 14, 15.5, 'clear', 0);
  assert.equal(metrics.totalIdentities, 5000);
  assert.ok(metrics.activeTier1RigCount <= 6);
  assert.ok(metrics.activeTier2MeshCount <= 10);
  mgr.dispose(scene);
  sharedWildlifeAssetCache.disposeAll();
});
