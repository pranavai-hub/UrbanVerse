import { CharacterSkillsPhase121, ProgressionSnapshotP121 } from './characterSkillsPhase121';
import { ClothingCustomisationPhase122, ClothingSnapshotP122 } from './clothingCustomisationPhase122';
import { CharacterAnimationController123 } from './characterAnimationActionsPhase123';
import { DashboardSnapshotP124, VehicleDashboardPhase124 } from './vehicleDashboardPhase124';
import { RadioSnapshotP125, VehicleRadioPhase125 } from './vehicleRadioPhase125';
import { GarageSnapshotP126, VehicleCustomisationGaragePhase126 } from './vehicleCustomisationGaragePhase126';
import { PublicTransportExperiencePhase127, PublicTransportSnapshotP127 } from './publicTransportExperiencePhase127';
import { AviationOperationsPhase128, AviationSnapshotP128 } from './aviationOperationsPhase128';
import { MarineOperationsPhase129, MarineSnapshotP129 } from './marineOperationsPhase129';
import { TrafficIntelligencePhase130, TrafficSnapshotP130 } from './trafficIntelligencePhase130';

// ============================================================================
// UNIFIED PHASES 121–130 COORDINATOR
// Persists all new character, vehicle, radio, garage, transport, aviation,
// marine, and traffic state under a single backward-compatible localStorage key.
// Strictly stops at Phase 130 — NO Phase 131 code.
// ============================================================================

export const EXPANSION_P121_130_STORAGE_KEY = 'urbanverse_expansion_p121_130_v1';

export interface ExpansionSnapshotP121To130 {
  version: 1;
  savedAtIso: string;
  currentDay: number;
  phase121: ProgressionSnapshotP121;
  phase122: ClothingSnapshotP122;
  phase124: DashboardSnapshotP124;
  phase125: RadioSnapshotP125;
  phase126: GarageSnapshotP126;
  phase127: PublicTransportSnapshotP127;
  phase128: AviationSnapshotP128;
  phase129: MarineSnapshotP129;
  phase130: TrafficSnapshotP130;
}

export class WorldExpansionPhase121To130 {
  public readonly skills = new CharacterSkillsPhase121();
  public readonly clothing = new ClothingCustomisationPhase122();
  public readonly animation = new CharacterAnimationController123();
  public readonly dashboard = new VehicleDashboardPhase124();
  public readonly radio = new VehicleRadioPhase125();
  public readonly garage = new VehicleCustomisationGaragePhase126();
  public readonly transit = new PublicTransportExperiencePhase127();
  public readonly aviation = new AviationOperationsPhase128();
  public readonly marine = new MarineOperationsPhase129();
  public readonly traffic = new TrafficIntelligencePhase130();

  private currentDay = 0;
  private loadedOnce = false;

  public getCurrentDay(): number {
    return this.currentDay;
  }

  public stepExpansionDay(targetDay: number, options: { weather?: string; gameHour?: number; matchHeadline?: string | null } = {}) {
    const cleanDay = Math.max(0, Math.floor(targetDay));
    if (cleanDay <= this.currentDay) {
      return { settled: false, day: this.currentDay };
    }
    this.currentDay = cleanDay;
    const weather = options.weather ?? 'clear';
    this.skills.stepNpcProgressionDay();
    this.transit.stepTransitDay(cleanDay, weather);
    this.aviation.stepAviationDay(cleanDay);
    this.marine.stepMarineDay();
    this.traffic.cycleSignals(options.gameHour ?? 12);

    this.radio.pushWorldEventBulletin('weather', `Day ${cleanDay} forecast: ${weather.replace('_', ' ').toUpperCase()}.`, cleanDay);
    if (options.matchHeadline) {
      this.radio.pushWorldEventBulletin('sports', options.matchHeadline, cleanDay);
    }
    return { settled: true, day: cleanDay };
  }

  public getPhase121To130Audit() {
    return {
      phasesImplemented: [121, 122, 123, 124, 125, 126, 127, 128, 129, 130],
      phase131Started: false,
      currentDay: this.currentDay,
      phase121: this.skills.getAuditSummary(),
      phase122: this.clothing.getAuditSummary(),
      phase123: this.animation.getAuditSummary(),
      phase124: this.dashboard.getSettings(),
      phase125: this.radio.getAuditSummary(),
      phase126: this.garage.getAuditSummary(),
      phase127: this.transit.getAuditSummary(),
      phase128: this.aviation.getAuditSummary(),
      phase129: this.marine.getAuditSummary(),
      phase130: this.traffic.getAuditSummary(),
    };
  }

  public exportSnapshot(): ExpansionSnapshotP121To130 {
    return {
      version: 1,
      savedAtIso: new Date().toISOString(),
      currentDay: this.currentDay,
      phase121: this.skills.exportSnapshot(),
      phase122: this.clothing.exportSnapshot(),
      phase124: this.dashboard.exportSnapshot(),
      phase125: this.radio.exportSnapshot(),
      phase126: this.garage.exportSnapshot(),
      phase127: this.transit.exportSnapshot(),
      phase128: this.aviation.exportSnapshot(),
      phase129: this.marine.exportSnapshot(),
      phase130: this.traffic.exportSnapshot(),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<ExpansionSnapshotP121To130>;
    if (snap.version !== 1) return false;
    if (typeof snap.currentDay === 'number' && Number.isFinite(snap.currentDay)) {
      this.currentDay = Math.max(0, Math.floor(snap.currentDay));
    }
    const results = [
      this.skills.importSnapshot(snap.phase121),
      this.clothing.importSnapshot(snap.phase122),
      this.dashboard.importSnapshot(snap.phase124),
      this.radio.importSnapshot(snap.phase125),
      this.garage.importSnapshot(snap.phase126),
      this.transit.importSnapshot(snap.phase127),
      this.aviation.importSnapshot(snap.phase128),
      this.marine.importSnapshot(snap.phase129),
      this.traffic.importSnapshot(snap.phase130),
    ];
    return results.some(Boolean);
  }

  public saveToLocalStorage(): boolean {
    try {
      if (typeof localStorage === 'undefined') return false;
      localStorage.setItem(EXPANSION_P121_130_STORAGE_KEY, JSON.stringify(this.exportSnapshot()));
      return true;
    } catch {
      return false;
    }
  }

  public loadFromLocalStorageOnce(): boolean {
    if (this.loadedOnce) return false;
    this.loadedOnce = true;
    try {
      if (typeof localStorage === 'undefined') return false;
      const raw = localStorage.getItem(EXPANSION_P121_130_STORAGE_KEY);
      if (!raw) return false;
      return this.importSnapshot(JSON.parse(raw));
    } catch {
      return false;
    }
  }
}

let singleton: WorldExpansionPhase121To130 | null = null;

export function getWorldExpansionPhase121To130(): WorldExpansionPhase121To130 {
  if (!singleton) singleton = new WorldExpansionPhase121To130();
  return singleton;
}
