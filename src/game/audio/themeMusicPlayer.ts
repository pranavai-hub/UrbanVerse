// Official UrbanVerse Theme Song Player
// Plays "URBANVERSE — RUN INTO THE UNKNOWN" on menu screens using a single
// singleton HTMLAudioElement with MP3 primary + M4A fallback, smooth fade-out
// on gameplay start, autoplay-gesture handling, graceful missing-file fallback,
// and persistent Music settings (enabled, volume, main-menu playback preference).

export const THEME_SONG_TITLE = 'RUN INTO THE UNKNOWN';
export const THEME_SONG_FULL_TITLE = 'URBANVERSE — RUN INTO THE UNKNOWN';
export const THEME_SONG_URL = '/assets/audio/run-into-the-unknown.mp3';
export const THEME_SONG_FALLBACK_URL = '/assets/audio/run-into-the-unknown.m4a';
export const THEME_MUSIC_STORAGE_KEY = 'urbanverse_theme_music_v1';

const FADE_OUT_MS = 900;
const FADE_IN_MS = 650;
const FADE_STEP_MS = 35;

export interface ThemeMusicSettings {
  musicEnabled: boolean;
  musicVolume: number; // 0.0 .. 1.0
  mainMenuMusicEnabled: boolean;
}

export interface ThemeMusicContext {
  audioMuted: boolean;
  isInMenu: boolean;
  isPaused: boolean;
  isConversationOpen: boolean;
}

export interface ThemeMusicSnapshot extends ThemeMusicSettings {
  isPlaying: boolean;
  isMuted: boolean;
  isFadingOut: boolean;
  awaitingGesture: boolean;
  loadError: boolean;
  trackTitle: string;
  trackFullTitle: string;
  trackUrl: string;
  effectiveVolume: number;
}

export const DEFAULT_THEME_MUSIC_SETTINGS: ThemeMusicSettings = {
  musicEnabled: true,
  musicVolume: 0.45,
  mainMenuMusicEnabled: true,
};

export function clampMusicVolume(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_THEME_MUSIC_SETTINGS.musicVolume;
  return Math.max(0, Math.min(1, Math.round(value * 100) / 100));
}

export function parseThemeMusicSettings(rawJson: string | null): ThemeMusicSettings {
  if (!rawJson || typeof rawJson !== 'string') return { ...DEFAULT_THEME_MUSIC_SETTINGS };
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...DEFAULT_THEME_MUSIC_SETTINGS };
    }
    return {
      musicEnabled:
        typeof parsed.musicEnabled === 'boolean'
          ? parsed.musicEnabled
          : DEFAULT_THEME_MUSIC_SETTINGS.musicEnabled,
      musicVolume:
        typeof parsed.musicVolume === 'number'
          ? clampMusicVolume(parsed.musicVolume)
          : DEFAULT_THEME_MUSIC_SETTINGS.musicVolume,
      mainMenuMusicEnabled:
        typeof parsed.mainMenuMusicEnabled === 'boolean'
          ? parsed.mainMenuMusicEnabled
          : DEFAULT_THEME_MUSIC_SETTINGS.mainMenuMusicEnabled,
    };
  } catch {
    return { ...DEFAULT_THEME_MUSIC_SETTINGS };
  }
}

export function selectPreferredAudioSource(
  canPlayType?: (mime: string) => string
): { url: string; fallbackUrl: string } {
  if (!canPlayType) {
    return { url: THEME_SONG_URL, fallbackUrl: THEME_SONG_FALLBACK_URL };
  }
  const mp3Support = canPlayType('audio/mpeg');
  const m4aSupport = canPlayType('audio/mp4; codecs="mp4a.40.2"') || canPlayType('audio/mp4');
  if (mp3Support === 'probably' || mp3Support === 'maybe') {
    return { url: THEME_SONG_URL, fallbackUrl: THEME_SONG_FALLBACK_URL };
  }
  if (m4aSupport === 'probably' || m4aSupport === 'maybe') {
    return { url: THEME_SONG_FALLBACK_URL, fallbackUrl: THEME_SONG_URL };
  }
  return { url: THEME_SONG_URL, fallbackUrl: THEME_SONG_FALLBACK_URL };
}

export function shouldThemeMusicPlay(params: {
  audioMuted: boolean;
  musicMuted: boolean;
  musicEnabled: boolean;
  mainMenuMusicEnabled: boolean;
  manualPlayOverride: boolean;
  userPaused: boolean;
  isInMenu: boolean;
  musicVolume: number;
}): boolean {
  if (params.audioMuted || params.musicMuted || !params.musicEnabled) return false;
  if (params.userPaused) return false;
  if (!params.isInMenu) return false;
  if (!params.mainMenuMusicEnabled && !params.manualPlayOverride) return false;
  return clampMusicVolume(params.musicVolume) > 0;
}

export function computeThemeMusicTargetVolume(params: {
  audioMuted: boolean;
  musicMuted?: boolean;
  musicEnabled: boolean;
  musicVolume: number;
  isInMenu?: boolean;
  mainMenuMusicEnabled?: boolean;
  manualPlayOverride?: boolean;
  userPaused?: boolean;
  isPaused: boolean;
  isConversationOpen: boolean;
}): number {
  if (params.audioMuted || params.musicMuted || !params.musicEnabled) return 0;
  if (params.userPaused) return 0;
  if (params.isInMenu === false) return 0;
  if (params.mainMenuMusicEnabled === false && !params.manualPlayOverride) return 0;
  const base = clampMusicVolume(params.musicVolume);
  if (base <= 0) return 0;
  if (params.isConversationOpen) return Math.round(base * 0.28 * 1000) / 1000;
  if (params.isPaused) return Math.round(base * 0.45 * 1000) / 1000;
  return base;
}

type Listener = (snapshot: ThemeMusicSnapshot) => void;

class ThemeMusicPlayer {
  private audio: HTMLAudioElement | null = null;
  private activeUrl = THEME_SONG_URL;
  private fallbackUrl = THEME_SONG_FALLBACK_URL;
  private fallbackAttempted = false;
  private loadError = false;

  private settings: ThemeMusicSettings = { ...DEFAULT_THEME_MUSIC_SETTINGS };
  private settingsLoaded = false;

  private context: ThemeMusicContext = {
    audioMuted: false,
    isInMenu: true,
    isPaused: false,
    isConversationOpen: false,
  };

  private isPlaying = false;
  private isFadingOut = false;
  private musicMuted = false;
  private userPaused = false;
  private manualPlayOverride = false;
  private awaitingGesture = false;
  private userUnlocked = false;
  private fadeTimer: ReturnType<typeof setInterval> | null = null;
  private listeners = new Set<Listener>();

  private loadSettingsOnce() {
    if (this.settingsLoaded) return;
    this.settingsLoaded = true;
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    try {
      this.settings = parseThemeMusicSettings(localStorage.getItem(THEME_MUSIC_STORAGE_KEY));
    } catch {
      this.settings = { ...DEFAULT_THEME_MUSIC_SETTINGS };
    }
  }

  private saveSettings() {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(THEME_MUSIC_STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore storage quota or privacy-mode errors
    }
  }

  private clearFadeTimer() {
    if (this.fadeTimer !== null) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private handleAudioError = () => {
    const el = this.audio;
    if (!el) return;
    if (!this.fallbackAttempted && this.fallbackUrl && this.fallbackUrl !== this.activeUrl) {
      this.fallbackAttempted = true;
      this.activeUrl = this.fallbackUrl;
      el.src = this.activeUrl;
      el.load();
      if (this.userUnlocked && this.shouldPlay()) {
        this.attemptPlay(el, false);
      } else {
        this.emit();
      }
      return;
    }
    this.clearFadeTimer();
    this.isPlaying = false;
    this.isFadingOut = false;
    this.loadError = true;
    this.emit();
  };

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (this.audio) return this.audio;

    const el = new Audio();
    const chosen = selectPreferredAudioSource((mime) => el.canPlayType(mime));
    this.activeUrl = chosen.url;
    this.fallbackUrl = chosen.fallbackUrl;
    this.fallbackAttempted = false;
    this.loadError = false;

    el.src = this.activeUrl;
    el.loop = true;
    el.preload = 'metadata';
    el.setAttribute('playsinline', '');
    el.setAttribute('aria-label', THEME_SONG_FULL_TITLE);
    el.volume = this.getEffectiveVolume();

    el.addEventListener('play', () => {
      this.isPlaying = true;
      this.awaitingGesture = false;
      this.loadError = false;
      this.emit();
    });
    el.addEventListener('pause', () => {
      this.isPlaying = false;
      this.emit();
    });
    el.addEventListener('ended', () => {
      if (!el.loop) {
        this.isPlaying = false;
        this.emit();
      }
    });
    el.addEventListener('error', this.handleAudioError);

    this.audio = el;
    return el;
  }

  private shouldPlay(): boolean {
    this.loadSettingsOnce();
    return shouldThemeMusicPlay({
      audioMuted: this.context.audioMuted,
      musicMuted: this.musicMuted,
      musicEnabled: this.settings.musicEnabled,
      mainMenuMusicEnabled: this.settings.mainMenuMusicEnabled,
      manualPlayOverride: this.manualPlayOverride,
      userPaused: this.userPaused,
      isInMenu: this.context.isInMenu,
      musicVolume: this.settings.musicVolume,
    });
  }

  private getEffectiveVolume(): number {
    this.loadSettingsOnce();
    return computeThemeMusicTargetVolume({
      audioMuted: this.context.audioMuted,
      musicMuted: this.musicMuted,
      musicEnabled: this.settings.musicEnabled,
      mainMenuMusicEnabled: this.settings.mainMenuMusicEnabled,
      manualPlayOverride: this.manualPlayOverride,
      userPaused: this.userPaused,
      isInMenu: this.context.isInMenu,
      musicVolume: this.settings.musicVolume,
      isPaused: this.context.isPaused,
      isConversationOpen: this.context.isConversationOpen,
    });
  }

  private fadeVolumeTo(el: HTMLAudioElement, targetVol: number, durationMs: number, onDone?: () => void) {
    this.clearFadeTimer();
    const clampedTarget = Math.max(0, Math.min(1, targetVol));
    const startVol = Math.max(0, Math.min(1, el.volume));
    if (durationMs <= 0 || Math.abs(clampedTarget - startVol) < 0.008) {
      el.volume = clampedTarget;
      onDone?.();
      return;
    }

    const totalSteps = Math.max(1, Math.round(durationMs / FADE_STEP_MS));
    let step = 0;
    this.fadeTimer = setInterval(() => {
      step += 1;
      const ratio = Math.min(1, step / totalSteps);
      el.volume = Math.max(0, Math.min(1, startVol + (clampedTarget - startVol) * ratio));
      if (ratio >= 1) {
        this.clearFadeTimer();
        el.volume = clampedTarget;
        onDone?.();
      }
    }, FADE_STEP_MS);
  }

  private attemptPlay(el: HTMLAudioElement, fadeIn: boolean) {
    if (this.loadError) return;
    const target = this.getEffectiveVolume();
    if (target <= 0) return;

    if (fadeIn && el.paused) {
      el.volume = 0;
    } else if (!fadeIn) {
      el.volume = target;
    }

    const maybePromise = el.play();
    if (maybePromise && typeof maybePromise.then === 'function') {
      maybePromise
        .then(() => {
          this.awaitingGesture = false;
          this.isPlaying = true;
          this.isFadingOut = false;
          if (fadeIn) {
            this.fadeVolumeTo(el, this.getEffectiveVolume(), FADE_IN_MS);
          } else {
            el.volume = this.getEffectiveVolume();
          }
          this.emit();
        })
        .catch(() => {
          // Browser blocked autoplay until next direct user interaction
          this.awaitingGesture = true;
          this.isPlaying = false;
          this.isFadingOut = false;
          this.emit();
        });
    }
  }

  private applyPlayback(options?: { fadeOnExit?: boolean; fadeOnEnter?: boolean; forceStart?: boolean }) {
    const el = this.ensureAudio();
    if (!el) return;
    if (this.loadError) {
      this.isPlaying = false;
      this.emit();
      return;
    }

    const target = this.getEffectiveVolume();
    const wantPlay = this.shouldPlay() && target > 0;

    if (!wantPlay) {
      if (!el.paused) {
        if (options?.fadeOnExit) {
          this.isFadingOut = true;
          this.emit();
          this.fadeVolumeTo(el, 0, FADE_OUT_MS, () => {
            this.isFadingOut = false;
            if (!this.shouldPlay()) {
              el.pause();
            }
            this.emit();
          });
        } else {
          this.clearFadeTimer();
          this.isFadingOut = false;
          el.volume = 0;
          el.pause();
        }
      } else {
        this.clearFadeTimer();
        this.isFadingOut = false;
        el.volume = 0;
      }
      return;
    }

    // Desired state: playing on the menu
    this.isFadingOut = false;
    if (el.paused) {
      if (this.userUnlocked || options?.forceStart) {
        this.attemptPlay(el, Boolean(options?.fadeOnEnter));
      } else {
        // Attempt gentle autoplay; browsers that allow it will play immediately,
        // and browsers that block it set awaitingGesture = true until first click/tap.
        this.attemptPlay(el, Boolean(options?.fadeOnEnter));
      }
    } else {
      // Already playing — adjust volume smoothly without restarting currentTime!
      if (options?.fadeOnEnter) {
        this.fadeVolumeTo(el, target, FADE_IN_MS);
      } else {
        this.clearFadeTimer();
        el.volume = target;
      }
    }
  }

  private emit() {
    const snap = this.getSnapshot();
    this.listeners.forEach((listener) => listener(snap));
  }

  public getSnapshot(): ThemeMusicSnapshot {
    this.loadSettingsOnce();
    return {
      musicEnabled: this.settings.musicEnabled,
      musicVolume: this.settings.musicVolume,
      mainMenuMusicEnabled: this.settings.mainMenuMusicEnabled,
      isPlaying: this.isPlaying,
      isMuted: this.musicMuted || this.context.audioMuted,
      isFadingOut: this.isFadingOut,
      awaitingGesture: this.awaitingGesture,
      loadError: this.loadError,
      trackTitle: THEME_SONG_TITLE,
      trackFullTitle: THEME_SONG_FULL_TITLE,
      trackUrl: this.activeUrl,
      effectiveVolume: this.getEffectiveVolume(),
    };
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public unlockAndPlay(): void {
    this.loadSettingsOnce();
    this.userUnlocked = true;
    this.awaitingGesture = false;
    if (!this.context.isInMenu) return;
    if (!this.shouldPlay()) return;
    this.applyPlayback({ fadeOnEnter: false, forceStart: true });
  }

  public syncContext(nextContext: Partial<ThemeMusicContext>): void {
    this.loadSettingsOnce();
    const prevInMenu = this.context.isInMenu;
    this.context = {
      ...this.context,
      ...nextContext,
    };
    const nextInMenu = this.context.isInMenu;

    if (prevInMenu && !nextInMenu) {
      // Entering gameplay: smoothly fade out and stop, and clear manual override
      this.manualPlayOverride = false;
      this.applyPlayback({ fadeOnExit: true });
    } else if (!prevInMenu && nextInMenu) {
      // Returning to main menu: smoothly fade back in if enabled and not manually paused
      this.applyPlayback({ fadeOnEnter: true });
    } else {
      // Same screen context (switching menu tabs/modals or changing mute): never restart track
      this.applyPlayback({ fadeOnExit: false, fadeOnEnter: false });
    }
    this.emit();
  }

  public togglePlayPause(): boolean {
    this.loadSettingsOnce();
    this.userUnlocked = true;
    if (this.isPlaying) {
      this.userPaused = true;
      this.manualPlayOverride = false;
      this.applyPlayback({ fadeOnExit: false });
    } else {
      this.userPaused = false;
      this.musicMuted = false;
      this.manualPlayOverride = true;
      if (!this.settings.musicEnabled) {
        this.settings.musicEnabled = true;
        this.saveSettings();
      }
      this.applyPlayback({ fadeOnEnter: false, forceStart: true });
    }
    this.emit();
    return !this.userPaused;
  }

  public toggleMuted(): boolean {
    this.loadSettingsOnce();
    this.userUnlocked = true;
    this.musicMuted = !this.musicMuted;
    if (!this.musicMuted && this.userPaused) {
      this.userPaused = false;
    }
    this.applyPlayback({ fadeOnExit: false, fadeOnEnter: !this.musicMuted });
    this.emit();
    return this.musicMuted;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.loadSettingsOnce();
    this.settings.musicEnabled = Boolean(enabled);
    this.saveSettings();
    if (this.settings.musicEnabled) {
      this.userUnlocked = true;
      this.userPaused = false;
      this.musicMuted = false;
    }
    this.applyPlayback({ fadeOnExit: !this.settings.musicEnabled, fadeOnEnter: this.settings.musicEnabled });
    this.emit();
  }

  public toggleMusicEnabled(): boolean {
    this.loadSettingsOnce();
    const next = !this.settings.musicEnabled;
    this.setMusicEnabled(next);
    return next;
  }

  public setMainMenuMusicEnabled(enabled: boolean): void {
    this.loadSettingsOnce();
    this.settings.mainMenuMusicEnabled = Boolean(enabled);
    this.saveSettings();
    if (!this.settings.mainMenuMusicEnabled) {
      this.manualPlayOverride = false;
    } else {
      this.userUnlocked = true;
      this.userPaused = false;
    }
    this.applyPlayback({
      fadeOnExit: !this.settings.mainMenuMusicEnabled,
      fadeOnEnter: this.settings.mainMenuMusicEnabled,
    });
    this.emit();
  }

  public setMusicVolume(volume: number): void {
    this.loadSettingsOnce();
    this.settings.musicVolume = clampMusicVolume(volume);
    this.saveSettings();
    if (this.settings.musicVolume > 0 && this.musicMuted) {
      this.musicMuted = false;
    }
    this.applyPlayback({ fadeOnExit: false, fadeOnEnter: false });
    this.emit();
  }

  public dispose(): void {
    this.clearFadeTimer();
    if (this.audio) {
      this.audio.removeEventListener('error', this.handleAudioError);
      this.audio.pause();
      this.audio.src = '';
      this.audio = null;
    }
    this.isPlaying = false;
    this.isFadingOut = false;
  }
}

export const themeMusicPlayer = new ThemeMusicPlayer();
