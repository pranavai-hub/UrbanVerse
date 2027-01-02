import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  HERO_FEMALE_MODEL,
  HERO_MALE_MODEL,
  RocketboxManifest,
  buildRocketboxClipsFromBinary,
  decodeClipTrackQuaternions,
  pickCrowdRocketboxModel,
  resolveExtendedGlbAction,
} from './rocketboxRealAssets';

const PEOPLE_DIR = path.resolve(process.cwd(), 'public', 'assets', 'models', 'people');
const MANIFEST_PATH = path.join(PEOPLE_DIR, 'rocketbox_manifest.json');
const CLIPS_BIN_PATH = path.join(PEOPLE_DIR, 'rocketbox_clips.bin');
const LICENSE_PATH = path.join(PEOPLE_DIR, 'LICENSE-Microsoft-Rocketbox.txt');

test('MIT license file and all 16 real Rocketbox GLB models + person_01 alias exist with valid glTF magic bytes', () => {
  assert.ok(fs.existsSync(LICENSE_PATH), 'LICENSE-Microsoft-Rocketbox.txt must exist');
  const license = fs.readFileSync(LICENSE_PATH, 'utf8');
  assert.match(license, /MIT License/i);
  assert.match(license, /Microsoft/i);

  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as RocketboxManifest;
  assert.equal(manifest.models.length, 16, 'manifest must contain all 16 extracted Rocketbox characters');
  assert.ok(manifest.models.some((m) => m.filename === HERO_MALE_MODEL), 'hero male model must be present');
  assert.ok(manifest.models.some((m) => m.filename === HERO_FEMALE_MODEL), 'hero female model must be present');

  for (const mod of manifest.models) {
    const glbPath = path.join(PEOPLE_DIR, mod.filename);
    assert.ok(fs.existsSync(glbPath), `Missing GLB: ${mod.filename}`);
    const buf = fs.readFileSync(glbPath);
    assert.equal(buf.toString('ascii', 0, 4), 'glTF', `${mod.filename} must start with glTF magic header`);
    assert.equal(buf.length, mod.bytes, `${mod.filename} byte length must match manifest`);

    for (const [matName, relTex] of Object.entries(mod.textures)) {
      const texPath = path.join(PEOPLE_DIR, relTex);
      assert.ok(fs.existsSync(texPath), `Missing texture for ${mod.filename} (${matName}): ${relTex}`);
      assert.ok(fs.statSync(texPath).size > 512, `Texture looks empty: ${relTex}`);
    }
  }

  const aliasPath = path.join(PEOPLE_DIR, 'person_01.glb');
  assert.ok(fs.existsSync(aliasPath), 'person_01.glb compatibility alias must exist');
  const aliasBuf = fs.readFileSync(aliasPath);
  assert.equal(aliasBuf.toString('ascii', 0, 4), 'glTF');
});

test('rocketbox_clips.bin decodes all 22 gendered mo-cap clips with finite unit-length quaternions', () => {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as RocketboxManifest;
  const binBuf = fs.readFileSync(CLIPS_BIN_PATH);
  assert.equal(binBuf.length, manifest.clipsTotalBytes, 'clips binary size must match manifest');

  const arrayBuffer = binBuf.buffer.slice(binBuf.byteOffset, binBuf.byteOffset + binBuf.byteLength);
  const clips = buildRocketboxClipsFromBinary(manifest, arrayBuffer);
  const clipNames = Object.keys(clips);
  assert.equal(clipNames.length, 22, 'must decode all 22 male+female mo-cap clips');

  for (const required of [
    'mWalk',
    'mStroll',
    'mFast walk',
    'mCool walk',
    'mRun',
    'mSprint',
    'mStand',
    'mLook around',
    'mWave',
    'mCheer',
    'mClap',
    'fWalk',
    'fStroll',
    'fFast walk',
    'fCool walk',
    'fRun',
    'fSprint',
    'fStand',
    'fLook around',
    'fWave',
    'fCheer',
    'fClap',
  ]) {
    assert.ok(clips[required], `Missing decoded clip: ${required}`);
    assert.ok(clips[required].duration > 0.1, `Invalid duration on ${required}`);
    assert.ok(clips[required].tracks.length >= 20, `Too few bone tracks on ${required}`);
  }

  const mWalk = clips.mWalk;
  for (const track of mWalk.tracks) {
    for (let i = 0; i < track.values.length; i += 4) {
      const len = Math.hypot(
        track.values[i],
        track.values[i + 1],
        track.values[i + 2],
        track.values[i + 3]
      );
      assert.ok(Number.isFinite(len) && Math.abs(len - 1) < 1e-3, `Non-unit quaternion on ${track.name}: ${len}`);
    }
  }

  const zeroDecoded = decodeClipTrackQuaternions(new Int16Array([0, 0, 0, 0]));
  assert.deepEqual(Array.from(zeroDecoded), [0, 0, 0, 1]);
});

test('pickCrowdRocketboxModel assigns role-matched licensed GLBs and resolveExtendedGlbAction maps telemetry', () => {
  assert.equal(pickCrowdRocketboxModel({ isFemale: false, job: 'Police Officer' }, 0), 'police_male_01.glb');
  assert.equal(pickCrowdRocketboxModel({ isFemale: false, job: 'Firefighter' }, 0), 'fire_male_01.glb');
  assert.equal(pickCrowdRocketboxModel({ isFemale: true, job: 'Physiotherapist' }, 0), 'medical_female_01.glb');
  assert.equal(pickCrowdRocketboxModel({ isFemale: true, job: 'Baker' }, 0), 'female_adult_08.glb');
  assert.equal(pickCrowdRocketboxModel({ isFemale: true, job: 'Accountant' }, 0), 'business_female_02.glb');
  assert.equal(pickCrowdRocketboxModel({ isFemale: false, job: 'Journalist' }, 0), 'business_male_01.glb');

  assert.equal(resolveExtendedGlbAction('idle', 0, true, false, 0), 'stand');
  assert.equal(resolveExtendedGlbAction('walk_slow', 0.8, true, false, 0), 'stroll');
  assert.equal(resolveExtendedGlbAction('walk', 1.3, true, false, 0), 'walk');
  assert.equal(resolveExtendedGlbAction('walk_fast', 1.9, true, false, 0), 'fast_walk');
  assert.equal(resolveExtendedGlbAction('run', 3.0, true, false, 0), 'run');
  assert.equal(resolveExtendedGlbAction('sprint', 4.6, true, false, 0), 'sprint');
  assert.equal(resolveExtendedGlbAction('idle', 0, true, true, 0), 'sit');
  assert.equal(resolveExtendedGlbAction('idle', 0, false, false, 0), 'jump');
  assert.equal(resolveExtendedGlbAction('idle', 0, true, false, 1.0), 'wave');
});
