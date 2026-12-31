import {
  THEME_SONG_FALLBACK_URL,
  THEME_SONG_TITLE,
  THEME_SONG_URL,
} from '../audio/themeMusicPlayer';

// ============================================================================
// PHASE 125 — ADVANCED VEHICLE RADIO, 20 STATIONS & AUDIO CONTROLS SYSTEM
// Preserves original Song 001 ("RUN INTO THE UNKNOWN") MP3/M4A files verbatim.
// Honestly flags Song 002 ("THE WORLD IS YOURS") as mapped to the existing
// alternate theme asset (/assets/audio/urbanverse-theme.m4a) because no separate
// "the-world-is-yours.mp3" file exists on disk. Never claims placeholder audio
// files exist for fictional stations.
// ============================================================================

export type RadioEqPreset125 = 'flat' | 'bass_boost' | 'vocal_clear' | 'night_cruise';

export interface RadioStation125 {
  id: string;
  number: number;
  name: string;
  frequency: string;
  genre: string;
  host: string;
  programme: string;
  accentHex: string;
  audioSourceType: 'official_track' | 'ambient_synth' | 'talk_bulletin';
  trackTitle: string;
  artist: string;
  audioUrl: string | null;
  fallbackUrl: string | null;
  hasRealAudioFile: boolean;
  sourceNote: string;
}

export interface RadioBulletin125 {
  id: string;
  stationId: string;
  category: 'weather' | 'sports' | 'civic' | 'traffic';
  headline: string;
  day: number;
}

export interface RadioSnapshotP125 {
  version: 1;
  enabled: boolean;
  activeStationId: string;
  volume: number;
  muted: boolean;
  eqPreset: RadioEqPreset125;
  favouriteStationIds: string[];
  bulletins: RadioBulletin125[];
}

export const RADIO_STATIONS_125: readonly RadioStation125[] = [
  { id: 'rad_01', number: 1, name: 'UrbanVerse FM', frequency: '98.1 FM', genre: 'Mainstream Hits', host: 'Maya Alvarez', programme: 'Vice Bay Drive', accentHex: '#0ea5e9', audioSourceType: 'official_track', trackTitle: `Song 001 — ${THEME_SONG_TITLE}`, artist: 'UrbanVerse Official Soundtrack', audioUrl: THEME_SONG_URL, fallbackUrl: THEME_SONG_FALLBACK_URL, hasRealAudioFile: true, sourceNote: 'Confirmed official audio file' },
  { id: 'rad_02', number: 2, name: 'Neon Pulse', frequency: '99.4 FM', genre: 'Electronic Music', host: 'DJ Kairo', programme: 'Nightline Mix', accentHex: '#a855f7', audioSourceType: 'ambient_synth', trackTitle: 'Coastal Signal (Synth Bed)', artist: 'Neon Pulse Studio', audioUrl: null, fallbackUrl: null, hasRealAudioFile: false, sourceNote: 'Synthesised Web Audio preview' },
  { id: 'rad_03', number: 3, name: 'Velocity Radio', frequency: '100.7 FM', genre: 'High-Energy Music', host: 'Rohan Patel', programme: 'Highway Tempo', accentHex: '#ef4444', audioSourceType: 'ambient_synth', trackTitle: 'Apex Run (Tempo Loop)', artist: 'Velocity Sessions', audioUrl: null, fallbackUrl: null, hasRealAudioFile: false, sourceNote: 'Synthesised Web Audio preview' },
  { id: 'rad_04', number: 4, name: 'Classic Avenue', frequency: '101.2 FM', genre: 'Classic Hits', host: 'Elena Brooks', programme: 'Golden Drive', accentHex: '#f59e0b', audioSourceType: 'ambient_synth', trackTitle: 'Harbour Evening (Soft Tone)', artist: 'Classic Avenue Ensemble', audioUrl: null, fallbackUrl: null, hasRealAudioFile: false, sourceNote: 'Synthesised Web Audio preview' },
  { id: 'rad_05', number: 5, name: 'Skyline FM', frequency: '101.9 FM', genre: 'Pop Music', host: 'Chloe Tan', programme: 'Skyline Mornings', accentHex: '#ec4899', audioSourceType: 'ambient_synth', trackTitle: 'Baylight Breeze (Soft Tone)', artist: 'Skyline Collective', audioUrl: null, fallbackUrl: null, hasRealAudioFile: false, sourceNote: 'Synthesised Web Audio preview' },
  { id: 'rad_06', number: 6, name: 'Rhythm District', frequency: '102.5 FM', genre: 'Hip-Hop Instrumentals', host: 'Devon Cole', programme: 'Concrete Beats', accentHex: '#f97316', audioSourceType: 'ambient_synth', trackTitle: 'Downtown Beat (Loop)', artist: 'District Cuts', audioUrl: null, fallbackUrl: null, hasRealAudioFile: false, sourceNote: 'Synthesised Web Audio preview' },
  { id: 'rad_07', number: 7, name: 'Ocean Breeze', frequency: '103.1 FM', genre: 'Relaxing Music', host: 'Nadia Farah', programme: 'Tide & Calm', accentHex: '#14b8a6', audioSourceType: 'ambient_synth', trackTitle: 'Calm Shoreline (Ambient)', artist: 'Ocean Breeze Studio', audioUrl: null, fallbackUrl: null, hasRealAudioFile: false, sourceNote: 'Synthesised Web Audio preview' },
  { id: 'rad_08', number: 8, name: 'Midnight Drive', frequency: '103.8 FM', genre: 'Night Driving Music', host: 'Liam Mercer', programme: 'After Hours Bay', accentHex: '#6366f1', audioSourceType: 'ambient_synth', trackTitle: 'Blue Hour Cruise (Ambient)', artist: 'Midnight Collective', audioUrl: null, fallbackUrl: null, hasRealAudioFile: false, sourceNote: 'Synthesised Web Audio preview' },
  { id: 'rad_09', number: 9, name: 'Golden Era', frequency: '104.3 FM', genre: 'Retro Music', host: 'Arthur Reed', programme: 'Vintage Vinyl Hour', accentHex: '#d97706', audioSourceType: 'ambient_synth', trackTitle: 'Retro Boulevard (Tone)', artist: 'Golden Era Band', audioUrl: null, fallbackUrl: null, hasRealAudioFile: false, sourceNote: 'Synthesised Web Audio preview' },
  { id: 'rad_10', number: 10, name: 'Horizon Radio', frequency: '104.9 FM', genre: 'Cinematic Music', host: 'Sophia Chen', programme: 'Island Horizons', accentHex: '#38bdf8', audioSourceType: 'official_track', trackTitle: 'Song 002 — THE WORLD IS YOURS', artist: 'UrbanVerse Official Soundtrack', audioUrl: '/assets/audio/urbanverse-theme.m4a', fallbackUrl: THEME_SONG_URL, hasRealAudioFile: true, sourceNote: 'Uses existing urbanverse-theme.m4a asset' },
  { id: 'rad_11', number: 11, name: 'Rock Nation', frequency: '105.4 FM', genre: 'Rock Music', host: 'Jack Donovan', programme: 'Overpass Rock', accentHex: '#dc2626', audioSourceType: 'ambient_synth', trackTitle: 'Cliffside Drive (Tone)', artist: 'Rock Nation Session', audioUrl: null, fallbackUrl: null, hasRealAudioFile: false, sourceNote: 'Synthesised Web Audio preview' },
  { id: 'rad_12', number: 12, name: 'Digital Waves', frequency: '105.9 FM', genre: 'Synthwave', host: 'Zara Lin', programme: 'Neon Telemetry', accentHex: '#8b5cf6', audioSourceType: 'ambient_synth', trackTitle: 'Analog Grid (Synth)', artist: 'Digital Waves', audioUrl: null, fallbackUrl: null, hasRealAudioFile: false, sourceNote: 'Synthesised Web Audio preview' },
  { id: 'rad_13', number: 13, name: 'Sunrise FM', frequency: '106.4 FM', genre: 'Morning Music', host: 'Priya Nair', programme: 'First Light Vice Bay', accentHex: '#fbbf24', audioSourceType: 'ambient_synth', trackTitle: 'Morning Promenade (Tone)', artist: 'Sunrise Ensemble', audioUrl: null, fallbackUrl: null, hasRealAudioFile: false, sourceNote: 'Synthesised Web Audio preview' },
  { id: 'rad_14', number: 14, name: 'City Beats', frequency: '106.9 FM', genre: 'Dance Music', host: 'Carlos Vega', programme: 'Pier Club Sets', accentHex: '#22c55e', audioSourceType: 'ambient_synth', trackTitle: 'Boardwalk Tempo (Loop)', artist: 'City Beats Crew', audioUrl: null, fallbackUrl: null, hasRealAudioFile: false, sourceNote: 'Synthesised Web Audio preview' },
  { id: 'rad_15', number: 15, name: 'Country Roads', frequency: '107.3 FM', genre: 'Country Music', host: 'Samira Wells', programme: 'Greenfield Drive', accentHex: '#84cc16', audioSourceType: 'ambient_synth', trackTitle: 'Valley Highway (Acoustic Tone)', artist: 'Greenfield Acoustic', audioUrl: null, fallbackUrl: null, hasRealAudioFile: false, sourceNote: 'Synthesised Web Audio preview' },
  { id: 'rad_16', number: 16, name: 'Jazz Boulevard', frequency: '107.8 FM', genre: 'Jazz Music', host: 'Marcus Bell', programme: 'Late Lounge Jazz', accentHex: '#eab308', audioSourceType: 'ambient_synth', trackTitle: 'Harbour Quartet (Tone)', artist: 'Boulevard Trio', audioUrl: null, fallbackUrl: null, hasRealAudioFile: false, sourceNote: 'Synthesised Web Audio preview' },
  { id: 'rad_17', number: 17, name: 'Discovery Radio', frequency: '91.5 FM', genre: 'Science & Technology', host: 'Dr. Ananya Rao', programme: 'Smart Island Tech', accentHex: '#06b6d4', audioSourceType: 'talk_bulletin', trackTitle: 'Clean Energy & Transit Brief', artist: 'Discovery Radio Desk', audioUrl: null, fallbackUrl: null, hasRealAudioFile: false, sourceNote: 'Bulletin feed (text + light tone)' },
  { id: 'rad_18', number: 18, name: 'Urban News Network', frequency: '880 AM', genre: 'News & Updates', host: 'David Park', programme: 'Vice Bay Hourly', accentHex: '#64748b', audioSourceType: 'talk_bulletin', trackTitle: 'Live World-Event Bulletins', artist: 'UNN Newsroom', audioUrl: null, fallbackUrl: null, hasRealAudioFile: false, sourceNote: 'Event-driven newsroom bulletins' },
  { id: 'rad_19', number: 19, name: 'Sports Central', frequency: '930 AM', genre: 'Sports Coverage', host: 'Tariq Hassan', programme: 'Stadium Talk Live', accentHex: '#10b981', audioSourceType: 'talk_bulletin', trackTitle: 'Cricket & Football Round-Up', artist: 'Sports Central Desk', audioUrl: null, fallbackUrl: null, hasRealAudioFile: false, sourceNote: 'Live match result bulletins' },
  { id: 'rad_20', number: 20, name: 'Community Voice', frequency: '95.2 FM', genre: 'Local Programmes', host: 'Hannah Morales', programme: 'Neighbour Voices', accentHex: '#fb7185', audioSourceType: 'talk_bulletin', trackTitle: 'Civic & Community Notices', artist: 'Vice Bay Residents', audioUrl: null, fallbackUrl: null, hasRealAudioFile: false, sourceNote: 'Local announcements feed' },
] as const;

export class VehicleRadioPhase125 {
  private enabled = false;
  private activeStationId = 'rad_01';
  private volume = 0.45;
  private muted = false;
  private eqPreset: RadioEqPreset125 = 'flat';
  private favourites = new Set<string>(['rad_01', 'rad_10', 'rad_18']);
  private bulletins: RadioBulletin125[] = [
    { id: 'rb_0', stationId: 'rad_18', category: 'civic', headline: 'Vice Bay Transit & public services operating on schedule.', day: 0 },
  ];
  private seq = 1;

  public getState() {
    const station = RADIO_STATIONS_125.find((s) => s.id === this.activeStationId) ?? RADIO_STATIONS_125[0];
    return {
      enabled: this.enabled,
      activeStationId: station.id,
      station,
      volume: this.volume,
      muted: this.muted,
      eqPreset: this.eqPreset,
      favouriteStationIds: [...this.favourites],
      bulletins: this.bulletins.slice(0, 12),
    };
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public togglePower(): boolean {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  public selectStation(stationId: string): RadioStation125 | null {
    const found = RADIO_STATIONS_125.find((s) => s.id === stationId);
    if (!found) return null;
    this.activeStationId = found.id;
    return found;
  }

  public nextStation(): RadioStation125 {
    const idx = RADIO_STATIONS_125.findIndex((s) => s.id === this.activeStationId);
    const next = RADIO_STATIONS_125[(idx + 1) % RADIO_STATIONS_125.length];
    this.activeStationId = next.id;
    return next;
  }

  public prevStation(): RadioStation125 {
    const idx = RADIO_STATIONS_125.findIndex((s) => s.id === this.activeStationId);
    const prev = RADIO_STATIONS_125[(idx - 1 + RADIO_STATIONS_125.length) % RADIO_STATIONS_125.length];
    this.activeStationId = prev.id;
    return prev;
  }

  public setVolume(vol: number): number {
    this.volume = Number.isFinite(vol) ? Math.max(0, Math.min(1, Math.round(vol * 100) / 100)) : 0.45;
    return this.volume;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  public setEqPreset(preset: RadioEqPreset125): void {
    this.eqPreset = preset;
  }

  public toggleFavourite(stationId: string): boolean {
    if (!RADIO_STATIONS_125.some((s) => s.id === stationId)) return false;
    if (this.favourites.has(stationId)) {
      this.favourites.delete(stationId);
      return false;
    }
    this.favourites.add(stationId);
    return true;
  }

  public pushWorldEventBulletin(category: RadioBulletin125['category'], headline: string, day: number): void {
    const stationId = category === 'sports' ? 'rad_19' : category === 'civic' ? 'rad_20' : 'rad_18';
    this.bulletins.unshift({ id: `rb_${this.seq++}`, stationId, category, headline: headline.slice(0, 120), day });
    if (this.bulletins.length > 25) this.bulletins.length = 25;
  }

  public computeEffectiveVolume(inVehicle: boolean): number {
    if (!this.enabled || this.muted) return 0;
    return Math.round(this.volume * (inVehicle ? 1 : 0.35) * 1000) / 1000;
  }

  public getAuditSummary() {
    return {
      stationCount: RADIO_STATIONS_125.length,
      officialTrackStations: RADIO_STATIONS_125.filter((s) => s.hasRealAudioFile).length,
      activeStationId: this.activeStationId,
      favouritesCount: this.favourites.size,
      bulletinsCount: this.bulletins.length,
    };
  }

  public exportSnapshot(): RadioSnapshotP125 {
    return {
      version: 1,
      enabled: this.enabled,
      activeStationId: this.activeStationId,
      volume: this.volume,
      muted: this.muted,
      eqPreset: this.eqPreset,
      favouriteStationIds: [...this.favourites],
      bulletins: this.bulletins.slice(0, 20),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<RadioSnapshotP125>;
    if (snap.version !== 1) return false;
    if (typeof snap.enabled === 'boolean') this.enabled = snap.enabled;
    if (typeof snap.activeStationId === 'string' && RADIO_STATIONS_125.some((s) => s.id === snap.activeStationId)) {
      this.activeStationId = snap.activeStationId;
    }
    if (typeof snap.volume === 'number') this.setVolume(snap.volume);
    if (typeof snap.muted === 'boolean') this.muted = snap.muted;
    if (snap.eqPreset === 'flat' || snap.eqPreset === 'bass_boost' || snap.eqPreset === 'vocal_clear' || snap.eqPreset === 'night_cruise') {
      this.eqPreset = snap.eqPreset;
    }
    if (Array.isArray(snap.favouriteStationIds)) {
      const valid = new Set(RADIO_STATIONS_125.map((s) => s.id));
      this.favourites = new Set(snap.favouriteStationIds.filter((id) => typeof id === 'string' && valid.has(id)));
    }
    if (Array.isArray(snap.bulletins)) this.bulletins = snap.bulletins.slice(0, 20);
    return true;
  }
}
