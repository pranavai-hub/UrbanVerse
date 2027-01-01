import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  DEFAULT_PERSON_GLB_FILENAME,
  createGlbPersonAnimator,
  resetRocketboxCacheForTest,
  resolveGlbPersonActionFromState,
  tryLoadRocketboxAvatar,
} from './rocketboxLoader';
import {
  CAR_CONCEPT_GLB_URL,
  resetCarConceptCacheForTest,
  tryLoadCarConceptGlb,
} from '../vehicles/stage4Vehicles';

test('resolveGlbPersonActionFromState maps locomotion states to stand, walk, run, sit, and wave', () => {
  assert.equal(resolveGlbPersonActionFromState('idle'), 'stand');
  assert.equal(resolveGlbPersonActionFromState('walk'), 'walk');
  assert.equal(resolveGlbPersonActionFromState('walk_slow'), 'walk');
  assert.equal(resolveGlbPersonActionFromState('walk_fast'), 'walk');
  assert.equal(resolveGlbPersonActionFromState('run'), 'run');
  assert.equal(resolveGlbPersonActionFromState('sprint'), 'run');
  assert.equal(resolveGlbPersonActionFromState('sit'), 'sit');
  assert.equal(resolveGlbPersonActionFromState('driving'), 'sit');
  assert.equal(resolveGlbPersonActionFromState('greet'), 'wave');
});

test('createGlbPersonAnimator handles stand, walk, run, sit, and wave via bone fallback', () => {
  const root = new THREE.Group();
  const hips = new THREE.Bone();
  hips.name = 'Hips';
  hips.position.y = 0.95;
  const spine = new THREE.Bone();
  spine.name = 'Spine';
  const head = new THREE.Bone();
  head.name = 'Head';
  const rightArm = new THREE.Bone();
  rightArm.name = 'RightArm';
  const rightForeArm = new THREE.Bone();
  rightForeArm.name = 'RightForeArm';
  const leftUpLeg = new THREE.Bone();
  leftUpLeg.name = 'LeftUpLeg';
  const rightUpLeg = new THREE.Bone();
  rightUpLeg.name = 'RightUpLeg';

  root.add(hips);
  hips.add(spine, leftUpLeg, rightUpLeg);
  spine.add(head, rightArm);
  rightArm.add(rightForeArm);

  const animator = createGlbPersonAnimator(root, []);
  try {
    // Stand
    animator.update('stand', 0.05, 0.5);
    assert.equal(animator.currentAction, 'stand');
    const standHipsY = hips.position.y;

    // Walk
    for (let i = 0; i < 6; i++) animator.update('walk', 0.05, 0.3 + i * 0.05);
    assert.equal(animator.currentAction, 'walk');
    const walkLegAngle = Math.abs(leftUpLeg.quaternion.x);
    assert.ok(walkLegAngle > 0.02, 'walk must rotate upper leg bone');

    // Run
    for (let i = 0; i < 6; i++) animator.update('run', 0.05, 0.2 + i * 0.05);
    assert.equal(animator.currentAction, 'run');
    assert.ok(spine.quaternion.x > 0.02, 'run must lean spine forward');

    // Sit
    for (let i = 0; i < 12; i++) animator.update('sit', 0.05, 1.0 + i * 0.05);
    assert.equal(animator.currentAction, 'sit');
    assert.ok(hips.position.y < standHipsY * 0.85, 'sit must lower hips height');

    // Wave
    for (let i = 0; i < 10; i++) animator.update('wave', 0.05, 0.5 + i * 0.05);
    assert.equal(animator.currentAction, 'wave');
    assert.ok(Math.abs(rightArm.quaternion.z) > 0.3, 'wave must raise right arm');
  } finally {
    animator.dispose();
  }
});

test('createGlbPersonAnimator binds embedded AnimationClips when present', () => {
  const root = new THREE.Group();
  const hips = new THREE.Bone();
  hips.name = 'Hips';
  root.add(hips);

  const dummyTrack = new THREE.VectorKeyframeTrack('Hips.position', [0, 1], [0, 0.9, 0, 0, 1.0, 0]);
  const clips = [
    new THREE.AnimationClip('Idle', 1, [dummyTrack]),
    new THREE.AnimationClip('Walk_Loop', 1, [dummyTrack]),
    new THREE.AnimationClip('Run_Fast', 1, [dummyTrack]),
    new THREE.AnimationClip('Bench_Sit', 1, [dummyTrack]),
    new THREE.AnimationClip('Hello_Wave', 1, [dummyTrack]),
  ];

  const animator = createGlbPersonAnimator(root, clips);
  try {
    assert.equal(animator.hasClipFor('stand'), true);
    assert.equal(animator.hasClipFor('walk'), true);
    assert.equal(animator.hasClipFor('run'), true);
    assert.equal(animator.hasClipFor('sit'), true);
    assert.equal(animator.hasClipFor('wave'), true);
    animator.update('walk', 0.05, 0.5);
    assert.equal(animator.currentAction, 'walk');
    animator.update('wave', 0.05, 0.6);
    assert.equal(animator.currentAction, 'wave');
  } finally {
    animator.dispose();
  }
});

test('missing person and car GLBs warn once, reject SPA HTML fallback, and cache null', async () => {
  resetRocketboxCacheForTest();
  resetCarConceptCacheForTest();

  const origWindow = (globalThis as Record<string, unknown>).window;
  const origFetch = globalThis.fetch;
  const origWarn = console.warn;

  const warnings: string[] = [];
  const fetchUrls: string[] = [];

  (globalThis as Record<string, unknown>).window = {};
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    fetchUrls.push(url);
    return {
      ok: true,
      status: 200,
      headers: { get: (k: string) => (k.toLowerCase() === 'content-type' ? 'text/html; charset=utf-8' : null) },
    } as Response;
  }) as typeof fetch;
  console.warn = (...args: unknown[]) => {
    warnings.push(args.join(' '));
  };

  try {
    const p1 = await tryLoadRocketboxAvatar(DEFAULT_PERSON_GLB_FILENAME, false, 0x112233, 0x223344);
    const p2 = await tryLoadRocketboxAvatar(DEFAULT_PERSON_GLB_FILENAME, true, 0x334455, 0x445566);
    assert.equal(p1, null);
    assert.equal(p2, null);

    const c1 = await tryLoadCarConceptGlb(0xb91c1c);
    const c2 = await tryLoadCarConceptGlb(0x1d4ed8);
    assert.equal(c1, null);
    assert.equal(c2, null);

    assert.equal(fetchUrls.filter((u) => u.includes(DEFAULT_PERSON_GLB_FILENAME)).length, 1);
    assert.equal(fetchUrls.filter((u) => u.includes(CAR_CONCEPT_GLB_URL)).length, 1);
    assert.equal(warnings.length, 2);
    assert.ok(warnings[0].includes(`public/assets/models/people/${DEFAULT_PERSON_GLB_FILENAME}`));
    assert.ok(warnings[1].includes('public/assets/models/vehicles/car_concept.glb'));
  } finally {
    if (origWindow === undefined) delete (globalThis as Record<string, unknown>).window;
    else (globalThis as Record<string, unknown>).window = origWindow;
    globalThis.fetch = origFetch;
    console.warn = origWarn;
    resetRocketboxCacheForTest();
    resetCarConceptCacheForTest();
  }
});
