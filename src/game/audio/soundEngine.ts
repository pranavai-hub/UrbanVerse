// Zero-dependency Procedural Web Audio Engine for PROJECT URBANVERSE

class SoundEngine {
  private ctx: AudioContext | null = null;
  private isMuted = false;
  private userActivated = false;
  private unlockBound = false;

  private bindUnlockListeners() {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    const onFirstGesture = () => {
      this.userActivated = true;
      if (this.ctx && this.ctx.state === 'suspended' && !this.isMuted) {
        this.ctx.resume().catch(() => {});
      }
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
      window.removeEventListener('touchstart', onFirstGesture);
    };
    window.addEventListener('pointerdown', onFirstGesture, { passive: true, once: true });
    window.addEventListener('keydown', onFirstGesture, { passive: true, once: true });
    window.addEventListener('touchstart', onFirstGesture, { passive: true, once: true });
  }

  private hasUserActivation(): boolean {
    if (this.userActivated) return true;
    if (typeof navigator !== 'undefined') {
      const activation = (
        navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } }
      ).userActivation;
      if (activation?.hasBeenActive) {
        this.userActivated = true;
        return true;
      }
    }
    return false;
  }

  private ensureContext(): AudioContext | null {
    if (this.isMuted || typeof window === 'undefined') return null;
    this.bindUnlockListeners();
    if (!this.hasUserActivation()) {
      return null;
    }
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.ctx || this.ctx.state !== 'running') {
      return null;
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
  }

  public isAudioMuted(): boolean {
    return this.isMuted;
  }

  public playFootstep(sprinting = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = sprinting ? 115 : 88;
    const jitter = (Math.random() - 0.5) * 16;
    osc.frequency.setValueAtTime(baseFreq + jitter, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(35, ctx.currentTime + 0.065);

    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.065);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.07);
  }

  public playJump() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(310, ctx.currentTime + 0.14);

    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.16);
  }

  public playVehicleDoor(entering: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(entering ? 120 : 220, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(entering ? 260 : 110, ctx.currentTime + 0.18);

    gain.gain.setValueAtTime(0.09, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.19);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  }

  public playMissionChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = ctx.currentTime + idx * 0.08;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.09, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.29);
    });
  }

  public playEnginePulse(speedKmh: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    const freq = 48 + Math.min(220, Math.abs(speedKmh) * 0.85);
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.025, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.085);
  }

  public playCinematicSwell(variant: 'studio' | 'title' = 'studio') {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = variant === 'studio' ? [65.41, 130.81, 196.0] : [82.41, 164.81, 246.94, 329.63];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.015, now + 1.4);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(variant === 'studio' ? 0.045 : 0.038, now + 0.55);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.7);
    });
  }

  private lastWildlifeAudioMs = new Map<string, number>();

  private canTriggerSpatialWildlifeAudio(tag: string, minIntervalMs: number): boolean {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.lastWildlifeAudioMs.get(tag) ?? -Infinity;
    if (nowMs - prev < minIntervalMs) return false;
    this.lastWildlifeAudioMs.set(tag, nowMs);
    return true;
  }

  public playAnimalCall(profile: string, distanceM: number): number {
    const maxDist = 42;
    const atten = Math.max(0, 1 - distanceM / maxDist);
    if (atten <= 0.03) return 0;
    if (!this.canTriggerSpatialWildlifeAudio(`call_${profile}`, 2200)) return 0;
    const vol = Math.min(0.085, 0.075 * atten * atten);
    const ctx = this.ensureContext();
    if (!ctx) return vol;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    let fStart = 620;
    let fEnd = 920;
    let dur = 0.22;
    osc.type = 'triangle';

    switch (profile) {
      case 'birdsong':
        fStart = 1750 + Math.random() * 400;
        fEnd = 2480;
        dur = 0.16;
        osc.type = 'sine';
        break;
      case 'raptor':
        fStart = 1480;
        fEnd = 980;
        dur = 0.34;
        osc.type = 'sawtooth';
        break;
      case 'hoot':
        fStart = 390;
        fEnd = 330;
        dur = 0.42;
        osc.type = 'sine';
        break;
      case 'gull':
        fStart = 1280;
        fEnd = 1650;
        dur = 0.24;
        osc.type = 'triangle';
        break;
      case 'quack':
        fStart = 460;
        fEnd = 380;
        dur = 0.18;
        osc.type = 'sawtooth';
        break;
      case 'crow':
        fStart = 680;
        fEnd = 520;
        dur = 0.21;
        osc.type = 'sawtooth';
        break;
      case 'parrot':
        fStart = 1120;
        fEnd = 1780;
        dur = 0.2;
        osc.type = 'square';
        break;
      case 'bark':
        fStart = 340;
        fEnd = 210;
        dur = 0.13;
        osc.type = 'sawtooth';
        break;
      case 'meow':
        fStart = 580;
        fEnd = 820;
        dur = 0.28;
        osc.type = 'triangle';
        break;
      case 'howl':
        fStart = 310;
        fEnd = 520;
        dur = 0.62;
        osc.type = 'sine';
        break;
      case 'moo':
        fStart = 145;
        fEnd = 115;
        dur = 0.48;
        osc.type = 'sawtooth';
        break;
      case 'neigh':
        fStart = 560;
        fEnd = 890;
        dur = 0.38;
        osc.type = 'sawtooth';
        break;
      case 'bleat':
        fStart = 390;
        fEnd = 430;
        dur = 0.24;
        osc.type = 'triangle';
        break;
      case 'oink':
        fStart = 240;
        fEnd = 180;
        dur = 0.16;
        osc.type = 'sawtooth';
        break;
      case 'trumpet':
        fStart = 290;
        fEnd = 540;
        dur = 0.5;
        osc.type = 'sawtooth';
        break;
      case 'croak':
        fStart = 165;
        fEnd = 130;
        dur = 0.19;
        osc.type = 'triangle';
        break;
      default:
        fStart = 260;
        fEnd = 210;
        dur = 0.18;
        break;
    }

    osc.frequency.setValueAtTime(fStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(55, fEnd), now + dur);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
    return vol;
  }

  public playWingFlap(distanceM: number): number {
    const atten = Math.max(0, 1 - distanceM / 28);
    if (atten <= 0.05 || !this.canTriggerSpatialWildlifeAudio('wing', 900)) return 0;
    const vol = 0.04 * atten;
    const ctx = this.ensureContext();
    if (!ctx) return vol;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.09);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
    return vol;
  }

  public playWaterSplash(distanceM: number, heavy = false): number {
    const atten = Math.max(0, 1 - distanceM / 36);
    if (atten <= 0.05 || !this.canTriggerSpatialWildlifeAudio('splash', 1400)) return 0;
    const vol = (heavy ? 0.075 : 0.045) * atten;
    const ctx = this.ensureContext();
    if (!ctx) return vol;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 185 : 320, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + (heavy ? 0.28 : 0.16));
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + (heavy ? 0.3 : 0.17));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
    return vol;
  }

  public playAnimalStep(isHoof: boolean, distanceM: number): number {
    const atten = Math.max(0, 1 - distanceM / 22);
    if (atten <= 0.06 || !this.canTriggerSpatialWildlifeAudio('animal_step', 320)) return 0;
    const vol = (isHoof ? 0.042 : 0.025) * atten;
    const ctx = this.ensureContext();
    if (!ctx) return vol;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isHoof ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isHoof ? 135 : 88, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.055);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
    return vol;
  }

  private lastVehicleAudioMs = new Map<string, number>();

  private canTriggerVehicleAudio(tag: string, minIntervalMs: number): boolean {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.lastVehicleAudioMs.get(tag) ?? -Infinity;
    if (nowMs - prev < minIntervalMs) return false;
    this.lastVehicleAudioMs.set(tag, nowMs);
    return true;
  }

  public playVehiclePropulsionPulse(params: {
    profileTag: string;
    frequencyHz: number;
    volume: number;
    filterCutoffHz: number;
  }): boolean {
    if (params.volume <= 0.001 || params.frequencyHz <= 10) return false;
    if (!this.canTriggerVehicleAudio(`prop_${params.profileTag}`, 95)) return false;
    const ctx = this.ensureContext();
    if (!ctx) return false;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.max(200, Math.min(8000, params.filterCutoffHz)), now);

    osc.type =
      params.profileTag === 'ev_whine' || params.profileTag === 'wind_rush'
        ? 'sine'
        : params.profileTag === 'rotor_thump' || params.profileTag === 'bicycle_freewheel'
          ? 'triangle'
          : 'sawtooth';
    osc.frequency.setValueAtTime(params.frequencyHz, now);

    gain.gain.setValueAtTime(Math.min(0.06, params.volume), now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.095);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
    return true;
  }

  public playVehicleHorn(heavy = false): void {
    if (!this.canTriggerVehicleAudio('horn', 380)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = heavy ? [165, 208] : [415, 523];
    for (const f of freqs) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.032, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  }

  public playVehicleIndicatorClick(isOn: boolean): void {
    if (!this.canTriggerVehicleAudio('indicator', 220)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isOn ? 960 : 720, now);
    gain.gain.setValueAtTime(0.015, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.025);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  public playEmergencySirenPulse(highTone: boolean, distanceM = 0): void {
    const atten = Math.max(0, 1 - distanceM / 120);
    if (atten <= 0.04 || !this.canTriggerVehicleAudio('siren', 380)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(highTone ? 880 : 660, now);
    gain.gain.setValueAtTime(0.022 * atten * atten, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  public playRepairToolPulse(): void {
    if (!this.canTriggerVehicleAudio('repair_tool', 420)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Pneumatic wrench burst
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.linearRampToValueAtTime(340, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.22);
    gain.gain.setValueAtTime(0.025, now);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playCleanWashPulse(): void {
    if (!this.canTriggerVehicleAudio('clean_wash', 480)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.26);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.25);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playRainAmbiencePulse(
    intensity01: number,
    surfaceMode: 'open' | 'roof' | 'water' = 'open'
  ): void {
    const level = Math.max(0, Math.min(1, intensity01));
    if (level < 0.05 || !this.canTriggerVehicleAudio('weather_rain', 520)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.55);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(
      surfaceMode === 'roof' ? 780 : surfaceMode === 'water' ? 2100 : 1450,
      now
    );
    filter.Q.value = surfaceMode === 'roof' ? 1.4 : 0.65;
    const gain = ctx.createGain();
    const peak = 0.018 * level;
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.12);
    gain.gain.linearRampToValueAtTime(0.0005, now + 0.54);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playWindAmbiencePulse(
    strength01: number,
    biomeMode: 'urban' | 'forest' | 'coastal' = 'urban'
  ): void {
    const level = Math.max(0, Math.min(1, strength01));
    if (level < 0.12 || !this.canTriggerVehicleAudio('weather_wind', 720)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.72);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const baseFreq = biomeMode === 'coastal' ? 520 : biomeMode === 'forest' ? 380 : 290;
    filter.frequency.setValueAtTime(baseFreq, now);
    filter.frequency.linearRampToValueAtTime(baseFreq * 1.35, now + 0.36);
    filter.frequency.linearRampToValueAtTime(baseFreq * 0.85, now + 0.7);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(0.015 * level, now + 0.25);
    gain.gain.linearRampToValueAtTime(0.0005, now + 0.71);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playThunderPulse(distanceNorm = 0.35): void {
    const d = Math.max(0, Math.min(1, distanceNorm));
    if (!this.canTriggerVehicleAudio('weather_thunder', 2800)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 1.6 + d * 1.2;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.pow(1 - i / bufferSize, 1.45);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(160 - d * 65, now);
    const gain = ctx.createGain();
    const amp = 0.065 * (1 - d * 0.58);
    gain.gain.setValueAtTime(amp, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playFountainAmbiencePulse(distanceM: number): number {
    const maxDist = 36;
    const atten = Math.max(0, 1 - Math.max(0, distanceM) / maxDist);
    const vol = Math.min(0.055, 0.052 * atten * atten);
    if (vol < 0.0025 || !this.canTriggerVehicleAudio('ambient_fountain', 480)) return vol;
    const ctx = this.ensureContext();
    if (!ctx) return vol;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.52);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1680 + Math.random() * 340, now);
    filter.Q.value = 0.72;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.14);
    gain.gain.linearRampToValueAtTime(0.0005, now + 0.5);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    return vol;
  }

  public playDaytimeBirdChirp(): boolean {
    if (!this.canTriggerVehicleAudio('ambient_bird', 3200 + Math.random() * 2600)) return false;
    const ctx = this.ensureContext();
    if (!ctx) return false;
    const now = ctx.currentTime;
    const notes = 2 + (Math.random() > 0.55 ? 1 : 0);
    for (let i = 0; i < notes; i++) {
      const start = now + i * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const base = 1850 + Math.random() * 900;
      osc.frequency.setValueAtTime(base, start);
      osc.frequency.exponentialRampToValueAtTime(base * 1.28, start + 0.06);
      osc.frequency.exponentialRampToValueAtTime(base * 0.92, start + 0.1);
      gain.gain.setValueAtTime(0.0004, start);
      gain.gain.linearRampToValueAtTime(0.022, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0004, start + 0.105);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.11);
    }
    return true;
  }
}

export const soundEngine = new SoundEngine();
