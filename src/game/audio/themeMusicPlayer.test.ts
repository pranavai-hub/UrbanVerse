import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_THEME_MUSIC_SETTINGS,
  THEME_SONG_FALLBACK_URL,
  THEME_SONG_FULL_TITLE,
  THEME_SONG_TITLE,
  THEME_SONG_URL,
  clampMusicVolume,
  computeThemeMusicTargetVolume,
  parseThemeMusicSettings,
  selectPreferredAudioSource,
  shouldThemeMusicPlay,
} from './themeMusicPlayer';

test('theme song metadata and audio assets match RUN INTO THE UNKNOWN', () => {
  assert.equal(THEME_SONG_TITLE, 'RUN INTO THE UNKNOWN');
  assert.equal(THEME_SONG_FULL_TITLE, 'URBANVERSE — RUN INTO THE UNKNOWN');
  assert.equal(THEME_SONG_URL, '/assets/audio/run-into-the-unknown.mp3');
  assert.equal(THEME_SONG_FALLBACK_URL, '/assets/audio/run-into-the-unknown.m4a');
});

test('selectPreferredAudioSource chooses MP3 when supported and falls back to M4A', () => {
  const mp3Browser = selectPreferredAudioSource((mime) => (mime === 'audio/mpeg' ? 'probably' : ''));
  assert.equal(mp3Browser.url, THEME_SONG_URL);
  assert.equal(mp3Browser.fallbackUrl, THEME_SONG_FALLBACK_URL);

  const m4aOnlyBrowser = selectPreferredAudioSource((mime) => (mime.includes('audio/mp4') ? 'probably' : ''));
  assert.equal(m4aOnlyBrowser.url, THEME_SONG_FALLBACK_URL);
  assert.equal(m4aOnlyBrowser.fallbackUrl, THEME_SONG_URL);
});

test('clampMusicVolume clamps bounds and handles NaN', () => {
  assert.equal(clampMusicVolume(-0.4), 0);
  assert.equal(clampMusicVolume(1.8), 1);
  assert.equal(clampMusicVolume(0.556), 0.56);
  assert.equal(clampMusicVolume(Number.NaN), DEFAULT_THEME_MUSIC_SETTINGS.musicVolume);
});

test('parseThemeMusicSettings safely handles corrupt, legacy, and partial JSON', () => {
  assert.deepEqual(parseThemeMusicSettings(null), DEFAULT_THEME_MUSIC_SETTINGS);
  assert.deepEqual(parseThemeMusicSettings('{bad-json'), DEFAULT_THEME_MUSIC_SETTINGS);
  assert.deepEqual(parseThemeMusicSettings('[]'), DEFAULT_THEME_MUSIC_SETTINGS);
  assert.deepEqual(parseThemeMusicSettings('{"musicEnabled":false,"musicVolume":0.75}'), {
    musicEnabled: false,
    musicVolume: 0.75,
    mainMenuMusicEnabled: true,
  });
  assert.deepEqual(
    parseThemeMusicSettings('{"musicEnabled":true,"musicVolume":0.6,"mainMenuMusicEnabled":false}'),
    {
      musicEnabled: true,
      musicVolume: 0.6,
      mainMenuMusicEnabled: false,
    }
  );
  assert.deepEqual(parseThemeMusicSettings('{"musicVolume":2.5}'), {
    musicEnabled: true,
    musicVolume: 1,
    mainMenuMusicEnabled: true,
  });
});

test('shouldThemeMusicPlay stops during gameplay and respects user settings', () => {
  const base = {
    audioMuted: false,
    musicMuted: false,
    musicEnabled: true,
    mainMenuMusicEnabled: true,
    manualPlayOverride: false,
    userPaused: false,
    isInMenu: true,
    musicVolume: 0.5,
  };
  assert.equal(shouldThemeMusicPlay(base), true);
  assert.equal(shouldThemeMusicPlay({ ...base, isInMenu: false }), false);
  assert.equal(shouldThemeMusicPlay({ ...base, musicEnabled: false }), false);
  assert.equal(shouldThemeMusicPlay({ ...base, musicMuted: true }), false);
  assert.equal(shouldThemeMusicPlay({ ...base, audioMuted: true }), false);
  assert.equal(shouldThemeMusicPlay({ ...base, userPaused: true }), false);
  assert.equal(shouldThemeMusicPlay({ ...base, mainMenuMusicEnabled: false }), false);
  assert.equal(
    shouldThemeMusicPlay({ ...base, mainMenuMusicEnabled: false, manualPlayOverride: true }),
    true
  );
  assert.equal(shouldThemeMusicPlay({ ...base, musicVolume: 0 }), false);
});

test('computeThemeMusicTargetVolume fades to 0 in gameplay and respects mute and ducking', () => {
  assert.equal(
    computeThemeMusicTargetVolume({
      audioMuted: true,
      musicEnabled: true,
      musicVolume: 0.5,
      isInMenu: true,
      isPaused: false,
      isConversationOpen: false,
    }),
    0
  );
  assert.equal(
    computeThemeMusicTargetVolume({
      audioMuted: false,
      musicMuted: true,
      musicEnabled: true,
      musicVolume: 0.5,
      isInMenu: true,
      isPaused: false,
      isConversationOpen: false,
    }),
    0
  );
  assert.equal(
    computeThemeMusicTargetVolume({
      audioMuted: false,
      musicEnabled: true,
      musicVolume: 0.5,
      isInMenu: false,
      isPaused: false,
      isConversationOpen: false,
    }),
    0
  );
  assert.equal(
    computeThemeMusicTargetVolume({
      audioMuted: false,
      musicEnabled: true,
      musicVolume: 0.5,
      isInMenu: true,
      isPaused: false,
      isConversationOpen: false,
    }),
    0.5
  );
  assert.equal(
    computeThemeMusicTargetVolume({
      audioMuted: false,
      musicEnabled: true,
      musicVolume: 0.5,
      isInMenu: true,
      isPaused: true,
      isConversationOpen: false,
    }),
    0.225
  );
  assert.equal(
    computeThemeMusicTargetVolume({
      audioMuted: false,
      musicEnabled: true,
      musicVolume: 0.5,
      isInMenu: true,
      isPaused: false,
      isConversationOpen: true,
    }),
    0.14
  );
});
